'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Mic, Volume2, Play, Square, CheckCircle, Star, RefreshCw, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';

// 十二生肖单词数据 - 去掉中文名
const ZODIAC_WORDS = [
  { word: 'Rat', image: '/images/rat.jpg', example: '1' },
  { word: 'Ox', image: '/images/ox.jpg', example: '2' },
  { word: 'Tiger', image: '/images/tiger.jpg', example: '3' },
  { word: 'Rabbit', image: '/images/rabbit.jpg', example: '4' },
  { word: 'Dragon', image: '/images/dragon.jpg', example: '5' },
  { word: 'Snake', image: '/images/snake.jpg', example: '6' },
  { word: 'Horse', image: '/images/horse.jpg', example: '7' },
  { word: 'Goat', image: '/images/goat.jpg', example: '8' },
  { word: 'Monkey', image: '/images/monkey.jpg', example: '9' },
  { word: 'Rooster', image: '/images/rooster.jpg', example: '10' },
  { word: 'Dog', image: '/images/dog.jpg', example: '11' },
  { word: 'Pig', image: '/images/pig.jpg', example: '12' },
];

interface ScoreResult {
  stars: number;
  comment: string;
}

// 鼓励评语库
const ENCOURAGEMENTS = {
  3: [
    '太棒了！发音完美，你是个小天才！',
    '哇！读得超级好，继续加油！',
    '完美无缺！你已经成为发音小达人了！',
    '太厉害了！继续保持这个水平！',
    '优秀！你的发音和native speaker一样棒！',
    '了不起！继续探索更多有趣的英语吧！',
    '哇哇哇！简直不敢相信，太优秀了！',
    '你就是英语小明星，继续闪耀！',
    '发音标准到可以当小老师了！',
    '超级棒！继续保持，发音达人就是你！',
    '哇！太完美了，继续保持！',
    '太赞了！你的发音太棒了！',
  ],
  2: [
    '很好！再练习一下就更棒了！',
    '发音不错，继续努力哦！',
    '进步很大，再多听几遍示范！',
    '很棒！相信你会越来越好的！',
    '读得不错，注意一下音调会更好！',
    '不错不错，继续加油！',
    '很好听！再接再厉！',
    '发音越来越好了，继续保持！',
    '进步明显！再多练习几次会更好！',
    '声音很好听，注意发音细节更完美！',
  ],
  1: [
    '加油！多听几遍示范音，再试试！',
    '没关系，多练习几次就会越来越好！',
    '勇敢开口已经很棒了，再来一次！',
    '慢慢来，不着急，你一定能做到的！',
    '别灰心，多听多练，一定会进步！',
    '继续努力，你正在进步中！',
    '很勇敢！多听几遍示范再来！',
    '没关系，每个小朋友都是这样进步的！',
    '加油！再试试，你一定可以的！',
    '别放弃，继续努力！',
  ],
  0: [
    '别急，深呼吸，慢慢来！',
    '没关系，每个小朋友都是这样开始的！',
    '再试一次，老师相信你！',
    '勇敢尝试就是进步的开始！',
    '多听几遍示范，你会越来越棒的！',
    '别灰心，我们一起加油！',
    '深呼吸，再试一次！',
    '没关系，勇敢迈出第一步就是成功！',
  ],
};

// 星星动画组件
function StarRating({ stars, animated = false }: { stars: number; animated?: boolean }) {
  const [visibleStars, setVisibleStars] = useState(animated ? 0 : stars);

  useEffect(() => {
    if (animated && stars > 0) {
      const timer = setInterval(() => {
        setVisibleStars((prev) => {
          if (prev < stars) {
            return prev + 1;
          } else {
            clearInterval(timer);
            return prev;
          }
        });
      }, 300);
      return () => clearInterval(timer);
    } else {
      setVisibleStars(stars);
    }
  }, [stars, animated]);

  return (
    <div className="flex gap-1">
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          className={`w-10 h-10 transition-all duration-300 ${
            i <= visibleStars
              ? 'fill-yellow-400 text-yellow-400 scale-110'
              : 'fill-gray-200 text-gray-300'
          } ${animated && i <= visibleStars ? 'animate-bounce' : ''}`}
        />
      ))}
    </div>
  );
}

// 获取浏览器支持的音频格式
function getSupportedMimeType(): string {
  const types = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
    'audio/wav',
  ];
  
  for (const type of types) {
    try {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    } catch (e) {
      console.log('Type not supported:', type);
    }
  }
  
  return 'audio/webm';
}

// 音频播放函数
async function speakWord(word: string): Promise<void> {
  return new Promise((resolve) => {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = 'en-US';
      utterance.rate = 0.75;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      const voices = speechSynthesis.getVoices();
      const preferredVoice = voices.find(
        (v) =>
          (v.lang.includes('en') && v.lang.includes('US') && v.name.includes('Female')) ||
          (v.lang.includes('en') && v.lang.includes('US') && v.name.includes('Samantha')) ||
          (v.lang.includes('en') && v.lang.includes('US') && v.name.includes('Karen')) ||
          (v.lang.includes('en') && v.name.includes('Google US English'))
      ) || voices.find((v) => v.lang.includes('en-US')) || voices[0];

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();

      setTimeout(() => {
        speechSynthesis.speak(utterance);
      }, 100);
    } else {
      resolve();
    }
  });
}

// 设备兼容性检测
function checkDeviceCompatibility() {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isAndroid = /Android/.test(navigator.userAgent);
  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  
  return {
    isIOS,
    isAndroid,
    isSafari,
    hasMediaRecorder: 'MediaRecorder' in window,
    hasSpeechRecognition: 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window,
    hasGetUserMedia: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
  };
}

export default function ReadingPractice() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [hasRecording, setHasRecording] = useState(false);
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);
  const [score, setScore] = useState<ScoreResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [recognitionResult, setRecognitionResult] = useState<string>('');
  const [showPermissionTip, setShowPermissionTip] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isRecordingRef = useRef(false);
  const mimeTypeRef = useRef<string>('audio/webm');

  const currentWord = ZODIAC_WORDS[currentIndex];

  // 检测设备兼容性
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const info = checkDeviceCompatibility();
      
      if (info.isIOS && info.isSafari) {
        setShowPermissionTip(true);
      }
      
      // 预先检测支持的音频格式
      mimeTypeRef.current = getSupportedMimeType();
    }
  }, []);

  // 加载语音列表
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => {
        speechSynthesis.getVoices();
      };

      loadVoices();
      speechSynthesis.onvoiceschanged = loadVoices;

      return () => {
        speechSynthesis.cancel();
      };
    }
  }, []);

  // 初始化语音识别
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event) => {
          let finalTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            }
          }
          if (finalTranscript) {
            setRecognitionResult(finalTranscript.toLowerCase().trim());
          }
        };

        recognition.onerror = (event) => {
          console.error('Speech recognition error:', event.error);
          if (event.error === 'not-allowed') {
            setErrorMessage('请允许使用麦克风');
          }
        };

        recognitionRef.current = recognition;
      }
    }
  }, []);

  // 停止录音
  const stopRecording = useCallback(() => {
    if (recordingTimerRef.current) {
      clearTimeout(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    
    if (mediaRecorderRef.current && isRecordingRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      isRecordingRef.current = false;
    }
  }, []);

  // 播放示范音
  const playDemo = useCallback(async () => {
    setIsPlaying(true);
    await speakWord(currentWord.word);
    setIsPlaying(false);
  }, [currentWord.word]);

  // 开始录音
  const startRecording = useCallback(async () => {
    setErrorMessage('');
    setScore(null);
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        }
      });
      
      const mimeType = mimeTypeRef.current;
      
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      // 启动语音识别
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          console.log('Recognition already started');
        }
      }

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setRecordingUrl(url);
        setHasRecording(true);
        isRecordingRef.current = false;

        if (recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch (e) {
            console.log('Recognition already stopped');
          }
        }

        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start(100);
      setIsRecording(true);
      isRecordingRef.current = true;
      setRecognitionResult('');
      
      // 最大录音时间 10 秒
      recordingTimerRef.current = setTimeout(() => {
        if (isRecordingRef.current) {
          stopRecording();
        }
      }, 10000);
      
    } catch (error) {
      console.error('Error accessing microphone:', error);
      setErrorMessage('无法访问麦克风，请检查权限设置');
    }
  }, [stopRecording]);

  // 播放录音
  const playRecording = useCallback(() => {
    if (recordingUrl) {
      const audio = new Audio(recordingUrl);
      audioRef.current = audio;
      setIsPlayingRecording(true);
      audio.onended = () => setIsPlayingRecording(false);
      audio.onerror = () => {
        setIsPlayingRecording(false);
        setErrorMessage('播放录音失败');
      };
      audio.play();
    }
  }, [recordingUrl]);

  // 计算相似度 - 改进版
  function calculateSimilarity(str1: string, str2: string): number {
    // 标准化：转小写，去除多余空格
    const s1 = str1.toLowerCase().trim().replace(/\s+/g, ' ');
    const s2 = str2.toLowerCase().trim().replace(/\s+/g, ' ');
    
    // 完全匹配
    if (s1 === s2) return 1.0;
    
    // 包含匹配（识别结果包含目标单词，或目标单词包含识别结果）
    if (s1.includes(s2) || s2.includes(s1)) {
      return 0.9;
    }
    
    // 首字母匹配（更宽松的匹配）
    if (s1.length > 0 && s2.length > 0 && s1[0] === s2[0]) {
      // 如果首字母相同，根据长度给予不同分数
      const minLen = Math.min(s1.length, s2.length);
      const maxLen = Math.max(s1.length, s2.length);
      return 0.5 + (minLen / maxLen) * 0.3;
    }
    
    // 使用编辑距离
    const longer = s1.length > s2.length ? s1 : s2;
    const shorter = s1.length > s2.length ? s2 : s1;

    if (longer.length === 0) return 1.0;

    const editDistance = levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  function levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = [];

    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }

    return matrix[str2.length][str1.length];
  }

  // 提交评分 - 改用本地评分，更稳定
  const submitScore = useCallback(async () => {
    if (!recognitionResult) {
      setErrorMessage('请先录音');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      // 使用改进的本地评分
      const similarity = calculateSimilarity(
        recognitionResult.toLowerCase().trim(),
        currentWord.word.toLowerCase()
      );
      
      // 更宽松的评分标准
      let stars = 0;
      if (similarity >= 0.8) stars = 3;
      else if (similarity >= 0.4) stars = 2;
      else if (similarity >= 0.2) stars = 1;
      else stars = 1; // 默认给1星，鼓励继续练习

      const comments = ENCOURAGEMENTS[stars as keyof typeof ENCOURAGEMENTS];
      const comment = comments[Math.floor(Math.random() * comments.length)];
      
      // 延迟一下，让用户看到加载状态
      setTimeout(() => {
        setScore({ stars, comment });
        setIsLoading(false);
      }, 500);
      
    } catch (error) {
      console.error('Error scoring:', error);
      setErrorMessage('评分失败，请重试');
      setIsLoading(false);
    }
  }, [recognitionResult, currentWord.word]);

  // 重新录音
  const reRecord = useCallback(() => {
    setHasRecording(false);
    if (recordingUrl) {
      URL.revokeObjectURL(recordingUrl);
      setRecordingUrl(null);
    }
    setScore(null);
    setRecognitionResult('');
    setErrorMessage('');
  }, [recordingUrl]);

  // 下一题
  const nextWord = useCallback(() => {
    if (currentIndex < ZODIAC_WORDS.length - 1) {
      setCurrentIndex(currentIndex + 1);
      reRecord();
    }
  }, [currentIndex, reRecord]);

  // 上一题
  const prevWord = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      reRecord();
    }
  }, [currentIndex, reRecord]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 via-purple-50 to-pink-50 p-4">
      <div className="max-w-md mx-auto">
        {/* 标题 */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-purple-600 mb-2">
            <Sparkles className="inline-block w-6 h-6 mr-2 text-yellow-500" />
            十二生肖英语练习
            <Sparkles className="inline-block w-6 h-6 ml-2 text-yellow-500" />
          </h1>
          <Badge variant="secondary" className="text-sm">
            {currentIndex + 1} / {ZODIAC_WORDS.length}
          </Badge>
        </div>

        {/* 单词卡片 */}
        <Card className="p-6 mb-6 shadow-lg rounded-2xl border-2 border-purple-100 bg-white/80 backdrop-blur">
          {/* 奖牌装饰 */}
          <div className="flex justify-center mb-2">
            <div className="relative">
              <div className="w-16 h-16 bg-gradient-to-br from-yellow-300 to-yellow-500 rounded-full flex items-center justify-center shadow-lg">
                <span className="text-2xl font-bold text-yellow-800">{currentWord.example}</span>
              </div>
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-6 bg-gradient-to-b from-red-400 to-red-600 rounded-t-full" />
            </div>
          </div>

          {/* 图片展示 */}
          <div className="flex justify-center mb-4">
            <div className="w-44 h-44 rounded-2xl overflow-hidden shadow-lg bg-gray-100">
              <img
                src={currentWord.image}
                alt={currentWord.word}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          </div>

          {/* 单词 */}
          <div className="text-center mb-6">
            <span className="text-5xl font-bold text-gray-800 tracking-wider">
              {currentWord.word}
            </span>
          </div>

          {/* 操作按钮 */}
          <div className="flex justify-center gap-4">
            {/* 播放示范音 */}
            <Button
              onClick={playDemo}
              disabled={isPlaying || isRecording}
              className="rounded-full w-16 h-16 bg-gradient-to-br from-blue-400 to-purple-500 hover:from-blue-500 hover:to-purple-600 shadow-lg transition-all hover:scale-105"
            >
              {isPlaying ? (
                <Volume2 className="w-8 h-8 animate-pulse" />
              ) : (
                <Volume2 className="w-8 h-8" />
              )}
            </Button>

            {/* 录音/停止 */}
            <Button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isPlaying}
              className={`rounded-full w-16 h-16 shadow-lg transition-all hover:scale-105 ${
                isRecording
                  ? 'bg-gradient-to-br from-red-400 to-red-600 animate-pulse'
                  : 'bg-gradient-to-br from-green-400 to-teal-500 hover:from-green-500 hover:to-teal-600'
              }`}
            >
              {isRecording ? (
                <Square className="w-6 h-6 fill-white" />
              ) : (
                <Mic className="w-8 h-8" />
              )}
            </Button>
          </div>

          {/* 录音状态 */}
          {isRecording && (
            <div className="text-center mt-4">
              <div className="flex items-center justify-center gap-2 text-red-500">
                <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                <span className="text-sm font-medium">正在录音...</span>
              </div>
            </div>
          )}

          {/* 错误提示 */}
          {errorMessage && (
            <div className="text-center mt-4 text-red-500 text-sm">
              {errorMessage}
            </div>
          )}
        </Card>

        {/* 录音结果区域 */}
        {hasRecording && (
          <Card className="p-4 mb-6 shadow-md rounded-xl border-2 border-green-100 bg-white/80 backdrop-blur">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-gray-600">你的录音</span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={playRecording}
                  disabled={isPlayingRecording}
                  className="rounded-full"
                >
                  <Play className="w-4 h-4 mr-1" />
                  {isPlayingRecording ? '播放中' : '播放'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={reRecord}
                  className="rounded-full"
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  重录
                </Button>
              </div>
            </div>

            {/* 识别结果 */}
            {recognitionResult && (
              <div className="text-center mb-3 p-2 bg-gray-50 rounded-lg">
                <span className="text-xs text-gray-500">识别到的内容：</span>
                <p className="text-lg font-medium text-gray-700">
                  {recognitionResult}
                </p>
              </div>
            )}

            {/* 提交按钮 */}
            <Button
              onClick={submitScore}
              disabled={isLoading || !recognitionResult}
              className="w-full rounded-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-md"
            >
              {isLoading ? '评分中...' : '提交评分'}
            </Button>
          </Card>
        )}

        {/* 评分结果 */}
        {score && (
          <Card className="p-6 mb-6 shadow-lg rounded-2xl border-2 border-yellow-200 bg-gradient-to-br from-yellow-50 to-orange-50">
            <div className="text-center">
              <h2 className="text-xl font-bold text-gray-800 mb-4">评分结果</h2>

              {/* 星星 */}
              <div className="flex justify-center mb-4">
                <StarRating stars={score.stars} animated />
              </div>

              {/* 评语 */}
              <div className="p-4 bg-white/60 rounded-xl mb-4">
                <p className="text-lg text-gray-700 leading-relaxed">
                  {score.comment}
                </p>
              </div>

              {/* 对比 */}
              <div className="flex items-center justify-center gap-4 text-sm">
                <div className="text-center">
                  <p className="text-gray-500">标准发音</p>
                  <p className="text-xl font-bold text-purple-600">{currentWord.word}</p>
                </div>
                <CheckCircle className="w-6 h-6 text-green-500" />
                <div className="text-center">
                  <p className="text-gray-500">你的发音</p>
                  <p className="text-xl font-bold text-blue-600">{recognitionResult}</p>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* 导航按钮 */}
        <div className="flex justify-between items-center gap-4">
          <Button
            onClick={prevWord}
            disabled={currentIndex === 0}
            variant="outline"
            className="rounded-full"
          >
            <ChevronLeft className="w-5 h-5 mr-1" />
            上一题
          </Button>

          <div className="flex gap-1">
            {ZODIAC_WORDS.map((_, index) => (
              <div
                key={index}
                className={`w-3 h-3 rounded-full transition-all ${
                  index === currentIndex
                    ? 'bg-purple-500 scale-125'
                    : index < currentIndex
                    ? 'bg-green-400'
                    : 'bg-gray-300'
                }`}
              />
            ))}
          </div>

          <Button
            onClick={nextWord}
            disabled={currentIndex === ZODIAC_WORDS.length - 1}
            variant="outline"
            className="rounded-full"
          >
            下一题
            <ChevronRight className="w-5 h-5 ml-1" />
          </Button>
        </div>

        {/* 底部装饰 */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-400">
            加油！你正在成为发音小达人
          </p>
        </div>
      </div>
    </div>
  );
}
