const express = require('express');
const { SpeechClient } = require('@google-cloud/speech');
const Anthropic = require('@anthropic-ai/sdk');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const speechClient = new SpeechClient();
const anthropic = new Anthropic({
  apiKey: process.env.CLAUDE_API_KEY
});

app.post('/analyze-voice', async (req, res) => {
  try {
    const { audioBase64, mood, volume, characterName, characterPersonality } = req.body;

    const base64Audio = audioBase64.includes(',')
      ? audioBase64.split(',')[1]
      : audioBase64;

    const audio = {
      content: base64Audio,
    };

    const config = {
      encoding: 'WEBM_OPUS',
      sampleRateHertz: 48000,
      languageCode: 'ja-JP',
    };

    const request = {
      audio: audio,
      config: config,
    };

    const [response] = await speechClient.recognize(request);
    const transcription = response.results
      .map(result => result.alternatives[0].transcript)
      .join('\n');

    console.log('文字起こし:', transcription);
console.log('📊 音量レベル:', volume ? volume.toFixed(6) : 'N/A');
    const fortune = await generateFortune(transcription, mood, characterName, characterPersonality);

    res.json({
      success: true,
      transcription: transcription,
      fortune: fortune
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

async function generateFortune(transcription, mood, characterName, characterPersonality) {
  // 💳 課金後はこのコメントを外す ↓
  
  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 500,
    messages: [{
      role: "user",
      content: `${characterPersonality}

【朝の一声】
「${transcription}」

【声のトーン】
${mood}

あなたは${characterName}として、この人の朝の一声と声のトーンから、今日の運勢とアドバイスを200文字程度で占ってください。
必ずキャラクターの口調を守って、温かく前向きに占ってください。`
    }]
  });
  return message.content[0].text;
  
  
 
}
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✨ Server running on port ${PORT}`);
});
