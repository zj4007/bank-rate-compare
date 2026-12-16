// 长沙麻将规则工具类
class MahjongRules {
  constructor() {
    // 初始化麻将牌
    this.initCards();
  }

  // 初始化麻将牌
  initCards() {
    this.allCards = [];
    
    // 万子
    for (let i = 1; i <= 9; i++) {
      for (let j = 0; j < 4; j++) {
        this.allCards.push(`${i}万`);
      }
    }
    
    // 条子
    for (let i = 1; i <= 9; i++) {
      for (let j = 0; j < 4; j++) {
        this.allCards.push(`${i}条`);
      }
    }
    
    // 饼子
    for (let i = 1; i <= 9; i++) {
      for (let j = 0; j < 4; j++) {
        this.allCards.push(`${i}饼`);
      }
    }
    
    // 风牌
    const winds = ['东', '南', '西', '北'];
    winds.forEach(wind => {
      for (let j = 0; j < 4; j++) {
        this.allCards.push(`${wind}风`);
      }
    });
    
    // 箭牌
    const arrows = ['红中', '发财', '白板'];
    arrows.forEach(arrow => {
      for (let j = 0; j < 4; j++) {
        this.allCards.push(arrow);
      }
    });
  }

  // 检查是否为将牌（二五八）
  isJiang(card) {
    const value = card.charAt(0);
    return value === '2' || value === '5' || value === '8';
  }

  // 检查是否为顺子
  isShunzi(cards) {
    if (cards.length !== 3) return false;
    
    // 提取牌的数值
    const values = cards.map(card => {
      const value = card.charAt(0);
      return parseInt(value) || 0;
    }).sort((a, b) => a - b);
    
    // 检查是否连续
    return values[0] + 1 === values[1] && values[1] + 1 === values[2];
  }

  // 检查是否为刻子
  isKezi(cards) {
    if (cards.length !== 3) return false;
    return cards[0] === cards[1] && cards[1] === cards[2];
  }

  // 检查是否为对子
  isDuizi(cards) {
    if (cards.length !== 2) return false;
    return cards[0] === cards[1];
  }

  // 检查是否为七对
  isQiDui(cards) {
    if (cards.length !== 14) return false;
    
    // 统计每种牌的数量
    const cardCount = {};
    cards.forEach(card => {
      cardCount[card] = (cardCount[card] || 0) + 1;
    });
    
    // 检查是否有7个对子
    const pairs = Object.values(cardCount).filter(count => count === 2);
    return pairs.length === 7;
  }

  // 检查是否为清一色
  isQingYiSe(cards) {
    if (cards.length < 14) return false;
    
    // 检查所有牌是否为同一花色
    const suit = cards[0].substring(1);
    return cards.every(card => card.substring(1) === suit);
  }

  // 检查是否为碰碰胡
  isPengPengHu(cards) {
    if (cards.length !== 14) return false;
    
    // 统计每种牌的数量
    const cardCount = {};
    cards.forEach(card => {
      cardCount[card] = (cardCount[card] || 0) + 1;
    });
    
    // 检查是否由刻子和对子组成
    const counts = Object.values(cardCount);
    const hasDuizi = counts.some(count => count === 2);
    const allKeziOrDuizi = counts.every(count => count === 2 || count === 3 || count === 4);
    
    return hasDuizi && allKeziOrDuizi;
  }

  // 检查是否为将将胡
  isJiangJiangHu(cards) {
    if (cards.length !== 14) return false;
    
    // 检查所有牌是否为将牌
    return cards.every(card => this.isJiang(card));
  }

  // 检查是否可以胡牌
  canHu(cards) {
    if (cards.length !== 14) return false;
    
    // 检查特殊胡牌类型
    if (this.isQiDui(cards)) return true;
    if (this.isQingYiSe(cards)) return true;
    if (this.isPengPengHu(cards)) return true;
    if (this.isJiangJiangHu(cards)) return true;
    
    // 检查普通胡牌（4副牌加一对将）
    return this.checkNormalHu(cards);
  }

  // 检查普通胡牌
  checkNormalHu(cards) {
    // 统计每种牌的数量
    const cardCount = {};
    cards.forEach(card => {
      cardCount[card] = (cardCount[card] || 0) + 1;
    });
    
    // 尝试找到对子作为将
    for (const [card, count] of Object.entries(cardCount)) {
      if (count >= 2 && this.isJiang(card)) {
        // 假设这对牌作为将
        const tempCount = { ...cardCount };
        tempCount[card] -= 2;
        
        // 检查剩余的牌是否可以组成顺子或刻子
        if (this.checkAllGroups(tempCount)) {
          return true;
        }
      }
    }
    
    return false;
  }

  // 检查所有牌是否可以组成顺子或刻子
  checkAllGroups(cardCount) {
    // 过滤掉数量为0的牌
    const validCards = Object.entries(cardCount).filter(([_, count]) => count > 0);
    
    if (validCards.length === 0) return true;
    
    const [card, count] = validCards[0];
    
    // 尝试组成刻子
    if (count >= 3) {
      const tempCount = { ...cardCount };
      tempCount[card] -= 3;
      if (this.checkAllGroups(tempCount)) {
        return true;
      }
    }
    
    // 尝试组成顺子
    if (count >= 1) {
      // 提取牌的数值和花色
      const value = parseInt(card.charAt(0));
      const suit = card.substring(1);
      
      if (!isNaN(value) && value <= 7) {
        // 检查是否有连续的牌
        const next1 = `${value + 1}${suit}`;
        const next2 = `${value + 2}${suit}`;
        
        if (cardCount[next1] && cardCount[next2]) {
          const tempCount = { ...cardCount };
          tempCount[card] -= 1;
          tempCount[next1] -= 1;
          tempCount[next2] -= 1;
          
          if (this.checkAllGroups(tempCount)) {
            return true;
          }
        }
      }
    }
    
    return false;
  }
}

// AI分析引擎
class AIService {
  constructor() {
    this.rules = new MahjongRules();
    this.resetGameState();
  }

  // 重置游戏状态
  resetGameState() {
    this.myCards = [];
    this.discardedCards = [];
    this.opponentCards = [[], [], []]; // 三个对手的牌
    this.opponentDiscarded = [[], [], []]; // 三个对手打出的牌
    this.remainingCards = [...this.rules.allCards]; // 剩余牌池
  }

  // 更新我的手牌
  updateMyCards(cards) {
    this.myCards = cards;
    // 从剩余牌池中移除我的手牌
    this.updateRemainingCards();
  }

  // 更新已出牌
  updateDiscardedCards(cards) {
    this.discardedCards = cards;
    // 从剩余牌池中移除已出牌
    this.updateRemainingCards();
  }

  // 更新对手手牌
  updateOpponentCards(opponentIndex, cards) {
    if (opponentIndex >= 0 && opponentIndex < 3) {
      this.opponentCards[opponentIndex] = cards;
      // 从剩余牌池中移除对手手牌
      this.updateRemainingCards();
    }
  }

  // 更新对手打出的牌
  updateOpponentDiscarded(opponentIndex, cards) {
    if (opponentIndex >= 0 && opponentIndex < 3) {
      this.opponentDiscarded[opponentIndex] = cards;
      // 从剩余牌池中移除对手打出的牌
      this.updateRemainingCards();
    }
  }

  // 更新剩余牌池
  updateRemainingCards() {
    // 所有已知的牌
    const knownCards = [
      ...this.myCards,
      ...this.discardedCards,
      ...this.opponentCards.flat(),
      ...this.opponentDiscarded.flat()
    ];
    
    // 计算剩余牌池
    this.remainingCards = this.rules.allCards.filter(card => {
      // 统计牌在已知牌中的数量
      const knownCount = knownCards.filter(c => c === card).length;
      // 统计牌在所有牌中的数量（每种牌有4张）
      const totalCount = 4;
      // 剩余数量 = 总数量 - 已知数量
      return knownCount < totalCount;
    });
  }

  // 预测对手手牌
  predictOpponentCards(opponentIndex) {
    if (opponentIndex < 0 || opponentIndex >= 3) return [];
    
    const opponentDiscarded = this.opponentDiscarded[opponentIndex];
    const possibleCards = [];
    
    // 根据对手打出的牌预测可能需要的牌
    opponentDiscarded.forEach(card => {
      // 提取牌的数值和花色
      const value = parseInt(card.charAt(0));
      const suit = card.substring(1);
      
      if (!isNaN(value)) {
        // 可能需要的连续牌
        for (let i = value - 2; i <= value + 2; i++) {
          if (i >= 1 && i <= 9) {
            const possibleCard = `${i}${suit}`;
            if (!possibleCards.includes(possibleCard)) {
              possibleCards.push(possibleCard);
            }
          }
        }
      }
    });
    
    return possibleCards;
  }

  // 分析对手需要的牌
  analyzeOpponentNeeds(opponentIndex) {
    if (opponentIndex < 0 || opponentIndex >= 3) return [];
    
    const predictedCards = this.predictOpponentCards(opponentIndex);
    const neededCards = [];
    
    // 分析对手可能需要的牌
    predictedCards.forEach(card => {
      // 检查这张牌是否在剩余牌池中
      if (this.remainingCards.includes(card)) {
        neededCards.push(card);
      }
    });
    
    return neededCards;
  }

  // 评估出牌风险
  evaluateCardRisk(card) {
    let risk = 0;
    
    // 检查这张牌是否是对手可能需要的
    for (let i = 0; i < 3; i++) {
      const opponentNeeds = this.analyzeOpponentNeeds(i);
      if (opponentNeeds.includes(card)) {
        risk += 1;
      }
    }
    
    // 检查这张牌是否是将牌
    if (this.rules.isJiang(card)) {
      risk += 0.5;
    }
    
    return risk;
  }

  // 评估出牌收益
  evaluateCardValue(card) {
    let value = 0;
    
    // 检查这张牌对我手牌的影响
    const tempCards = [...this.myCards];
    const cardIndex = tempCards.indexOf(card);
    if (cardIndex > -1) {
      tempCards.splice(cardIndex, 1);
      
      // 检查剩余手牌的胡牌可能性
      if (this.rules.canHu([...tempCards, '任意牌'])) {
        value += 3;
      }
      
      // 检查是否有顺子或刻子
      if (this.hasGoodGroups(tempCards)) {
        value += 2;
      }
    }
    
    return value;
  }

  // 检查手牌是否有好的组合
  hasGoodGroups(cards) {
    // 统计每种牌的数量
    const cardCount = {};
    cards.forEach(card => {
      cardCount[card] = (cardCount[card] || 0) + 1;
    });
    
    // 检查是否有刻子或顺子
    for (const [card, count] of Object.entries(cardCount)) {
      if (count >= 3) {
        return true;
      }
      
      // 检查是否有顺子
      const value = parseInt(card.charAt(0));
      const suit = card.substring(1);
      
      if (!isNaN(value) && value <= 7) {
        const next1 = `${value + 1}${suit}`;
        const next2 = `${value + 2}${suit}`;
        
        if (cardCount[next1] && cardCount[next2]) {
          return true;
        }
      }
    }
    
    return false;
  }

  // 生成出牌建议
  generateRecommendation() {
    if (this.myCards.length === 0) return '暂无建议';
    
    let bestCard = null;
    let bestScore = -Infinity;
    
    // 评估每张手牌
    this.myCards.forEach(card => {
      const risk = this.evaluateCardRisk(card);
      const value = this.evaluateCardValue(card);
      const score = value - risk;
      
      if (score > bestScore) {
        bestScore = score;
        bestCard = card;
      }
    });
    
    return `建议打出: ${bestCard}`;
  }

  // 分析胡牌可能性
  analyzeWinPossibilities() {
    let winPossibilities = [];
    
    // 检查当前手牌是否可以胡牌
    if (this.rules.canHu(this.myCards)) {
      return ['当前手牌可以胡牌'];
    }
    
    // 检查需要哪些牌才能胡牌
    this.remainingCards.forEach(card => {
      const tempCards = [...this.myCards, card];
      if (this.rules.canHu(tempCards)) {
        winPossibilities.push(card);
      }
    });
    
    if (winPossibilities.length > 0) {
      return [`可以胡的牌: ${winPossibilities.join(', ')}`];
    } else {
      return ['当前没有胡牌可能性'];
    }
  }

  // 生成胡牌建议
  generateWinSuggestion() {
    const possibilities = this.analyzeWinPossibilities();
    return possibilities.join('\n');
  }

  // 分析完整牌局
  analyzeGameState() {
    // 预测每个对手的手牌
    const opponentPredictions = [];
    for (let i = 0; i < 3; i++) {
      const possibleCards = this.predictOpponentCards(i);
      const neededCards = this.analyzeOpponentNeeds(i);
      opponentPredictions.push({
        possibleCards: possibleCards.slice(0, 5), // 只显示前5种可能
        neededCards: neededCards.slice(0, 3) // 只显示前3种需要
      });
    }
    
    // 生成出牌建议
    const recommendation = this.generateRecommendation();
    
    // 生成胡牌建议
    const winSuggestion = this.generateWinSuggestion();
    
    return {
      opponentPredictions,
      recommendation,
      winSuggestion
    };
  }
}

// 导出单例实例
export default new AIService();