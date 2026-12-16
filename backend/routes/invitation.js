const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const logger = require('../utils/logger');

const INVITER_REWARD_POINTS = 50;
const INVITEE_REWARD_POINTS = 50;
const INVITER_USAGE_REWARD_POINTS = 30;

function generateInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

async function getOrCreateInviteCode(userId) {
  const [existing] = await pool.query(
    'SELECT invite_code FROM user_invitation_codes WHERE user_id = ?',
    [userId]
  );

  if (existing.length > 0) {
    return existing[0].invite_code;
  }

  let inviteCode;
  let isUnique = false;

  while (!isUnique) {
    inviteCode = generateInviteCode();
    const [check] = await pool.query(
      'SELECT id FROM user_invitation_codes WHERE invite_code = ?',
      [inviteCode]
    );
    if (check.length === 0) {
      isUnique = true;
    }
  }

  await pool.query(
    'INSERT INTO user_invitation_codes (user_id, invite_code) VALUES (?, ?)',
    [userId, inviteCode]
  );

  return inviteCode;
}

async function awardPoints(userId, points, reason) {
  await pool.query(
    `INSERT INTO user_points (user_id, total_points, available_points, daily_points, last_checkin_date) 
     VALUES (?, ?, ?, ?, CURDATE())
     ON DUPLICATE KEY UPDATE 
     total_points = total_points + ?,
     available_points = available_points + ?`,
    [userId, points, points, points, points]
  );

  await pool.query(
    'INSERT INTO point_transactions (user_id, points, type, description) VALUES (?, ?, ?, ?)',
    [userId, points, 'earn', reason]
  );

  logger.info(`用户 ${userId} 获得 ${points} 积分: ${reason}`);
}

router.get('/my-code', async (req, res) => {
  try {
    const userId = req.user.id;

    const inviteCode = await getOrCreateInviteCode(userId);

    const [stats] = await pool.query(
      'SELECT total_invites, completed_invites FROM user_invitation_codes WHERE user_id = ?',
      [userId]
    );

    res.json({
      success: true,
      data: {
        inviteCode,
        totalInvites: stats[0]?.total_invites || 0,
        completedInvites: stats[0]?.completed_invites || 0
      }
    });
  } catch (error) {
    logger.error('获取邀请码失败:', error);
    res.status(500).json({ success: false, message: '获取邀请码失败' });
  }
});

router.post('/use', async (req, res) => {
  try {
    const { inviteCode } = req.body;
    const userId = req.user.id;

    if (!inviteCode) {
      return res.status(400).json({ success: false, message: '请输入邀请码' });
    }

    const [invitationCode] = await pool.query(
      'SELECT user_id, total_invites FROM user_invitation_codes WHERE invite_code = ?',
      [inviteCode]
    );

    if (invitationCode.length === 0) {
      return res.status(400).json({ success: false, message: '邀请码不存在' });
    }

    const inviterId = invitationCode[0].user_id;

    if (inviterId === userId) {
      return res.status(400).json({ success: false, message: '不能使用自己的邀请码' });
    }

    const [existing] = await pool.query(
      'SELECT id FROM invitations WHERE inviter_id = ? AND invitee_id = ?',
      [inviterId, userId]
    );

    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: '您已经使用过该邀请码' });
    }

    await pool.query(
      `INSERT INTO invitations (inviter_id, invitee_id, invite_code, status, created_at) 
       VALUES (?, ?, ?, 'completed', NOW())`,
      [inviterId, userId, inviteCode]
    );

    const [invitation] = await pool.query(
      'SELECT id FROM invitations WHERE inviter_id = ? AND invitee_id = ?',
      [inviterId, userId]
    );

    await awardPoints(userId, INVITEE_REWARD_POINTS, `使用邀请码 ${inviteCode} 获得奖励`);
    await awardPoints(inviterId, INVITER_REWARD_POINTS, `邀请好友注册获得奖励`);

    await pool.query(
      `UPDATE user_invitation_codes 
       SET total_invites = total_invites + 1, 
           completed_invites = completed_invites + 1,
           updated_at = NOW() 
       WHERE user_id = ?`,
      [inviterId]
    );

    await pool.query(
      `INSERT INTO invitation_rewards (invitation_id, user_id, reward_type, points, reason) 
       VALUES (?, ?, 'invitee', ?, ?)`,
      [invitation[0].id, userId, INVITEE_REWARD_POINTS, '新用户使用邀请码奖励']
    );

    await pool.query(
      `INSERT INTO invitation_rewards (invitation_id, user_id, reward_type, points, reason) 
       VALUES (?, ?, 'inviter', ?, ?)`,
      [invitation[0].id, inviterId, INVITER_REWARD_POINTS, '邀请好友注册奖励']
    );

    res.json({
      success: true,
      message: `邀请码使用成功！您获得了 ${INVITEE_REWARD_POINTS} 积分`,
      data: {
        pointsEarned: INVITEE_REWARD_POINTS
      }
    });
  } catch (error) {
    logger.error('使用邀请码失败:', error);
    res.status(500).json({ success: false, message: '使用邀请码失败' });
  }
});

router.get('/records', async (req, res) => {
  try {
    const userId = req.user.id;

    const [invitations] = await pool.query(
      `SELECT i.id, i.status, i.created_at, i.completed_at,
              u.nickname, u.avatar,
              ir.points as reward_points
       FROM invitations i
       LEFT JOIN users u ON i.invitee_id = u.id
       LEFT JOIN invitation_rewards ir ON i.id = ir.invitation_id AND ir.reward_type = 'inviter'
       WHERE i.inviter_id = ?
       ORDER BY i.created_at DESC`,
      [userId]
    );

    const [totalStats] = await pool.query(
      'SELECT total_invites, completed_invites FROM user_invitation_codes WHERE user_id = ?',
      [userId]
    );

    const formattedInvitations = invitations.map(inv => ({
      id: inv.id,
      nickname: inv.nickname || '未设置昵称',
      avatar: inv.avatar,
      status: inv.status,
      rewardPoints: inv.reward_points || 0,
      createdAt: inv.created_at,
      completedAt: inv.completed_at
    }));

    res.json({
      success: true,
      data: {
        invitations: formattedInvitations,
        totalInvites: totalStats[0]?.total_invites || 0,
        completedInvites: totalStats[0]?.completed_invites || 0
      }
    });
  } catch (error) {
    logger.error('获取邀请记录失败:', error);
    res.status(500).json({ success: false, message: '获取邀请记录失败' });
  }
});

router.get('/rewards', async (req, res) => {
  try {
    const userId = req.user.id;

    const [rewards] = await pool.query(
      `SELECT ir.id, ir.points, ir.reason, ir.created_at,
              i.invite_code
       FROM invitation_rewards ir
       JOIN invitations i ON ir.invitation_id = i.id
       WHERE ir.user_id = ?
       ORDER BY ir.created_at DESC`,
      [userId]
    );

    const [totalRewarded] = await pool.query(
      `SELECT SUM(points) as total FROM invitation_rewards WHERE user_id = ?`,
      [userId]
    );

    res.json({
      success: true,
      data: {
        rewards,
        totalPoints: totalRewarded[0]?.total || 0
      }
    });
  } catch (error) {
    logger.error('获取奖励记录失败:', error);
    res.status(500).json({ success: false, message: '获取奖励记录失败' });
  }
});

router.post('/track-usage', async (req, res) => {
  try {
    const userId = req.user.id;

    const [invitation] = await pool.query(
      `SELECT id, inviter_id, invitee_points_rewarded FROM invitations 
       WHERE invitee_id = ? AND status = 'completed'`,
      [userId]
    );

    if (invitation.length === 0 || invitation[0].invitee_points_rewarded) {
      return res.json({ success: true, message: '无需奖励' });
    }

    const inviterId = invitation[0].inviterId;

    await awardPoints(inviterId, INVITER_USAGE_REWARD_POINTS, '被邀请人首次使用功能奖励');

    await pool.query(
      `UPDATE invitations SET inviter_points_rewarded = 1 WHERE id = ?`,
      [invitation[0].id]
    );

    await pool.query(
      `INSERT INTO invitation_rewards (invitation_id, user_id, reward_type, points, reason) 
       VALUES (?, ?, 'inviter', ?, ?)`,
      [invitation[0].id, inviterId, INVITER_USAGE_REWARD_POINTS, '被邀请人首次使用功能奖励']
    );

    res.json({
      success: true,
      message: '使用追踪成功'
    });
  } catch (error) {
    logger.error('追踪使用失败:', error);
    res.status(500).json({ success: false, message: '追踪使用失败' });
  }
});

module.exports = router;
