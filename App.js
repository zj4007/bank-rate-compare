import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import CameraView from './CameraView';
import RecognitionService from './RecognitionService';
import AIService from './AIService';

const { width, height } = Dimensions.get('window');

export default function App() {
  const [isScanning, setIsScanning] = useState(false);
  const [recognizedCards, setRecognizedCards] = useState([]);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [myCards, setMyCards] = useState([]);
  const [discardedCards, setDiscardedCards] = useState([]);

  // 初始化模型
  useEffect(() => {
    const loadModels = async () => {
      try {
        await RecognitionService.loadModels();
        console.log('模型加载成功');
      } catch (error) {
        console.error('模型加载失败:', error);
        Alert.alert('错误', '模型加载失败，请检查网络连接');
      }
    };

    loadModels();
  }, []);

  // 处理拍照和分析
  const handlePictureTaken = async (photo) => {
    try {
      setIsScanning(true);
      
      // 识别麻将牌
      const cards = await RecognitionService.recognize(photo.uri);
      setRecognizedCards(cards);
      
      // 模拟分析结果（实际应用中应该根据识别结果进行分析）
      simulateAnalysis(cards);
      
      setIsScanning(false);
    } catch (error) {
      console.error('分析失败:', error);
      Alert.alert('错误', '分析失败，请重试');
      setIsScanning(false);
    }
  };

  // 模拟分析结果
  const simulateAnalysis = (cards) => {
    // 模拟我的手牌
    const simulatedMyCards = [
      '一万', '一万', '二万', '三万', '四万', '五万', '六万', '七万', '八万', '九万', '九万', '九万', '东风', '东风'
    ];
    setMyCards(simulatedMyCards);
    
    // 模拟已出牌
    const simulatedDiscardedCards = [
      '二万', '三万', '四万', '五万', '六万', '七万', '八万'
    ];
    setDiscardedCards(simulatedDiscardedCards);
    
    // 更新AI服务的游戏状态
    AIService.updateMyCards(simulatedMyCards);
    AIService.updateDiscardedCards(simulatedDiscardedCards);
    
    // 分析游戏状态
    const result = AIService.analyzeGameState();
    setAnalysisResult(result);
  };

  // 处理错误
  const handleError = (error) => {
    console.error('摄像头错误:', error);
    Alert.alert('错误', '摄像头操作失败，请检查权限');
  };

  return (
    <View style={styles.container}>
      <StatusBar style="auto" />
      
      <View style={styles.header}>
        <Text style={styles.title}>长沙麻将AI助手</Text>
      </View>
      
      <CameraView 
        onPictureTaken={handlePictureTaken}
        onError={handleError}
      />
      
      <ScrollView style={styles.analysisContainer}>
        {isScanning ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>正在分析牌局...</Text>
          </View>
        ) : analysisResult ? (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>我的手牌</Text>
              <View style={styles.cardsContainer}>
                {myCards.map((card, index) => (
                  <View key={index} style={styles.card}>
                    <Text style={styles.cardText}>{card}</Text>
                  </View>
                ))}
              </View>
            </View>
            
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>已出牌</Text>
              <View style={styles.cardsContainer}>
                {discardedCards.map((card, index) => (
                  <View key={index} style={styles.card}>
                    <Text style={styles.cardText}>{card}</Text>
                  </View>
                ))}
              </View>
            </View>
            
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>对手分析</Text>
              {analysisResult.opponentPredictions.map((opponent, index) => (
                <View key={index} style={styles.opponentContainer}>
                  <Text style={styles.opponentTitle}>对手 {index + 1}</Text>
                  <Text style={styles.opponentText}>
                    可能手牌: {opponent.possibleCards.join(', ')}
                  </Text>
                  <Text style={styles.opponentText}>
                    需要牌: {opponent.neededCards.join(', ')}
                  </Text>
                </View>
              ))}
            </View>
            
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>出牌建议</Text>
              <View style={styles.recommendationContainer}>
                <Text style={styles.recommendationText}>
                  {analysisResult.recommendation}
                </Text>
              </View>
            </View>
            
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>胡牌分析</Text>
              <View style={styles.winContainer}>
                <Text style={styles.winText}>
                  {analysisResult.winSuggestion}
                </Text>
              </View>
            </View>
          </>
        ) : (
          <View style={styles.placeholderContainer}>
            <Text style={styles.placeholderText}>
              请点击拍照按钮分析牌局
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#4caf50',
    padding: 15,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  analysisContainer: {
    flex: 1,
    padding: 10,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#666',
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  cardsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  card: {
    backgroundColor: '#e3f2fd',
    padding: 8,
    borderRadius: 5,
    margin: 4,
    minWidth: 60,
    alignItems: 'center',
  },
  cardText: {
    fontSize: 14,
    fontWeight: '500',
  },
  opponentContainer: {
    marginBottom: 10,
    padding: 10,
    backgroundColor: '#f9f9f9',
    borderRadius: 5,
  },
  opponentTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  opponentText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 3,
  },
  recommendationContainer: {
    padding: 10,
    backgroundColor: '#e8f5e8',
    borderRadius: 5,
  },
  recommendationText: {
    fontSize: 16,
    color: '#2e7d32',
    fontWeight: '500',
  },
  winContainer: {
    padding: 10,
    backgroundColor: '#fff3e0',
    borderRadius: 5,
  },
  winText: {
    fontSize: 16,
    color: '#ef6c00',
    fontWeight: '500',
  },
  placeholderContainer: {
    padding: 40,
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
});