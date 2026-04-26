import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';

// 鼓励评语库
const ENCOURAGEMENTS = {
  3: [
    '太棒了！发音完美，你是个小天才！',
    '哇！读得超级好，继续加油！',
    '完美无缺！你已经成为发音小达人了！',
    '太厉害了！继续保持这个水平！',
    '优秀！你的发音和native speaker一样棒！',
    '了不起！继续探索更多有趣的英语吧！',
  ],
  2: [
    '很好！再练习一下就更棒了！',
    '发音不错，继续努力哦！',
    '进步很大，再多听几遍示范！',
    '很棒！相信你会越来越好的！',
    '读得不错，注意一下音调会更好！',
    '不错不错，继续加油！',
  ],
  1: [
    '加油！多听几遍示范音，再试试！',
    '没关系，多练习几次就会越来越好！',
    '勇敢开口已经很棒了，再来一次！',
    '慢慢来，不着急，你一定能做到的！',
    '别灰心，多听多练，一定会进步！',
    '继续努力，你正在进步中！',
  ],
  0: [
    '别急，深呼吸，慢慢来！',
    '没关系，每个小朋友都是这样开始的！',
    '再试一次，老师相信你！',
    '勇敢尝试就是进步的开始！',
    '多听几遍示范，你会越来越棒的！',
  ],
};

interface ScoreResult {
  stars: number;
  comment: string;
}

export async function POST(request: NextRequest) {
  try {
    const { targetWord, recognizedText } = await request.json();

    if (!targetWord || !recognizedText) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    const config = new Config();
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const client = new LLMClient(config, customHeaders);

    const messages: Array<{ role: 'user' | 'system' | 'assistant'; content: string }> = [
      {
        role: 'user',
        content: `你是 一个儿童英语发音评估专家。请评估孩子的英语发音并给出评分。

目标单词: "${targetWord}"
孩子朗读的内容: "${recognizedText}"

请从以下几个方面评估：
1. 发音准确度（是否读对了音）
2. 音素对应（每个字母的发音是否正确）
3. 整体流利度

请用JSON格式返回评估结果，只返回JSON，不要有其他内容：
{
  "stars": 0-3之间的数字，3表示完美，2表示较好，1表示一般，0表示需要很多练习
  "reason": 简短解释为什么给出这个评分（用中文）
}

注意：
- 如果孩子的发音与目标单词完全一致或非常接近，给予3星
- 如果发音基本正确但有小错误，给予2星
- 如果发音有较大错误但能听出是同一个词，给予1星
- 如果完全无法辨认，给予0星`,
      },
    ];

    let responseContent = '';
    try {
      const stream = client.stream(messages, {
        model: 'doubao-seed-2-0-mini-260215',
        temperature: 0.7,
      });

      for await (const chunk of stream) {
        if (chunk.content) {
          responseContent += chunk.content.toString();
        }
      }
    } catch (llmError) {
      console.error('LLM Error:', llmError);
      // 如果 LLM 调用失败，使用简单的相似度计算
      return NextResponse.json(calculateScoreFallback(targetWord, recognizedText));
    }

    // 解析 LLM 返回的 JSON
    try {
      const jsonMatch = responseContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        const stars = Math.max(0, Math.min(3, result.stars || 0));
        const comments = ENCOURAGEMENTS[stars as keyof typeof ENCOURAGEMENTS];
        const comment = result.reason || comments[Math.floor(Math.random() * comments.length)];

        return NextResponse.json({ stars, comment });
      }
    } catch (parseError) {
      console.error('Parse Error:', parseError);
    }

    // 解析失败，使用备用方案
    return NextResponse.json(calculateScoreFallback(targetWord, recognizedText));
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

function calculateScoreFallback(targetWord: string, recognizedText: string): ScoreResult {
  const target = targetWord.toLowerCase();
  const recognized = recognizedText.toLowerCase().trim();

  // 计算相似度
  const similarity = calculateSimilarity(target, recognized);

  let stars = 0;
  if (similarity >= 0.8) stars = 3;
  else if (similarity >= 0.5) stars = 2;
  else if (similarity >= 0.2) stars = 1;

  const comments = ENCOURAGEMENTS[stars as keyof typeof ENCOURAGEMENTS];
  const comment = comments[Math.floor(Math.random() * comments.length)];

  return { stars, comment };
}

function calculateSimilarity(str1: string, str2: string): number {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;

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
