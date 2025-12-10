import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';

// --- Game Constants & Data ---

const UPGRADES_LIST = [
  {
    id: 'water',
    name: '摸鱼喝水',
    icon: '💧',
    action: 'drink',
    baseCost: 15,
    baseIncome: 1,
    desc: '去茶水间接水，顺便发呆。 (+1 FP/s)'
  },
  {
    id: 'toilet',
    name: '带薪如厕',
    icon: '🚽',
    action: 'toilet',
    baseCost: 100,
    baseIncome: 5,
    desc: '最快乐的时光莫过于此。 (+5 FP/s)'
  },
  {
    id: 'gossip',
    name: '同事八卦',
    icon: '🗣️',
    action: 'idle',
    baseCost: 250,
    baseIncome: 12,
    desc: '在这个公司，秘密是传得最快的。 (+12 FP/s)'
  },
  {
    id: 'snack',
    name: '偷吃零食',
    icon: '🍪',
    action: 'eat',
    baseCost: 500,
    baseIncome: 20,
    desc: '抽屉里永远藏着好吃的。 (+20 FP/s)'
  },
  {
    id: 'boba',
    name: '点奶茶',
    icon: '🧋',
    action: 'drink',
    baseCost: 1200,
    baseIncome: 40,
    desc: '三分糖去冰，快乐加倍。 (+40 FP/s)'
  },
  {
    id: 'phone',
    name: '刷朋友圈',
    icon: '📱',
    action: 'phone',
    baseCost: 2000,
    baseIncome: 60,
    desc: '仅在该工作时间可见。 (+60 FP/s)'
  },
  {
    id: 'shopping',
    name: '逛淘宝',
    icon: '🛍️',
    action: 'phone',
    baseCost: 4500,
    baseIncome: 100,
    desc: '清空购物车，反正不用自己付钱(误)。 (+100 FP/s)'
  },
  {
    id: 'nap',
    name: '午休延时',
    icon: '💤',
    action: 'sleep',
    baseCost: 8000,
    baseIncome: 200,
    desc: '眼睛一闭一睁，下午过去了。 (+200 FP/s)'
  },
  {
    id: 'pretend',
    name: '假装工作',
    icon: '📑',
    action: 'idle',
    baseCost: 15000,
    baseIncome: 400,
    desc: '看起来很忙，其实在发呆。 (+400 FP/s)'
  },
];

const CLICK_UPGRADES = [
  {
    id: 'mouse',
    name: '静音鼠标',
    icon: '🖱️',
    baseCost: 50,
    power: 1,
    desc: '点击更隐蔽。 (+1 FP/click)'
  },
  {
    id: 'pad',
    name: '电竞桌垫',
    icon: '⬛',
    baseCost: 150,
    power: 2,
    desc: '丝般顺滑，摸鱼无阻。 (+2 FP/click)'
  },
  {
    id: 'keyboard',
    name: '机械键盘',
    icon: '⌨️',
    baseCost: 300,
    power: 3,
    desc: '手感更好，摸鱼更爽。 (+3 FP/click)'
  },
  {
    id: 'headphone',
    name: '降噪耳机',
    icon: '🎧',
    baseCost: 800,
    power: 6,
    desc: '听不见老板叫我，就是没叫我。 (+6 FP/click)'
  },
  {
    id: 'screen',
    name: '防窥膜',
    icon: '🖥️',
    baseCost: 1500,
    power: 12,
    desc: '老板再也看不清我在干嘛。 (+12 FP/click)'
  },
  {
    id: 'chair',
    name: '工学座椅',
    icon: '💺',
    baseCost: 3500,
    power: 25,
    desc: '腰不酸了，腿不疼了，摸鱼更有劲了。 (+25 FP/click)'
  },
  {
    id: 'dual_monitor',
    name: '双显示器',
    icon: '📺',
    baseCost: 8000,
    power: 50,
    desc: '左边写代码，右边看直播。 (+50 FP/click)'
  },
  {
    id: 'desk',
    name: '升降桌',
    icon: '🪜',
    baseCost: 20000,
    power: 120,
    desc: '站着摸鱼，健康加倍。 (+120 FP/click)'
  },
];

// --- Audio System (Web Audio API) ---

const AudioEngine = {
  ctx: null as AudioContext | null,
  isMuted: false,
  isInitialized: false,

  init() {
    if (this.isInitialized) return;
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.isInitialized = true;
    } catch (e) {
      console.error("Audio init failed", e);
    }
  },

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted && this.ctx) {
       this.ctx.suspend();
    } else if (!this.isMuted && this.ctx) {
       this.ctx.resume();
    }
    return this.isMuted;
  },

  // Generic Synth Tone
  playTone(freq: number, type: OscillatorType, duration: number, vol: number = 0.1, startTime: number = 0) {
    if (!this.ctx || this.isMuted) return;
    const t = startTime || this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(t);
    osc.stop(t + duration);
  },

  // Sound Effects
  playClick() {
    // Crisp keyboard click
    this.playTone(800 + Math.random() * 200, 'square', 0.05, 0.03);
  },

  playBuy() {
    // Cha-ching / Coin
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.playTone(1200, 'sine', 0.1, 0.05, t);
    this.playTone(1800, 'square', 0.2, 0.05, t + 0.08);
  },

  playWarningBeat() {
    // Low thrum, ominous
    this.playTone(100, 'sawtooth', 0.2, 0.1);
    this.playTone(80, 'sine', 0.2, 0.2);
  },

  playDangerAlarm() {
    // High pitch screech/siren
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.playTone(800, 'sawtooth', 0.1, 0.05, t);
    this.playTone(1200, 'sawtooth', 0.1, 0.05, t + 0.1);
  },
  
  playMusicNote(noteFreq: number, vol: number) {
    this.playTone(noteFreq, 'triangle', 0.3, vol);
  },
  
  playGameOver() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.playTone(400, 'sawtooth', 0.5, 0.2, t);
    this.playTone(300, 'sawtooth', 0.5, 0.2, t + 0.4);
    this.playTone(200, 'sawtooth', 1.0, 0.2, t + 0.8);
    this.playTone(100, 'sawtooth', 2.0, 0.2, t + 1.2);
  }
};

// --- CSS Styles (Pixel Art & Retro Theme) ---

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=VT323&display=swap');

  :root {
    --bg-color: #008080;
    --win-gray: #c0c0c0;
    --win-dark: #808080;
    --win-light: #ffffff;
    --win-blue: #000080;
    --text-color: #000000;
  }

  * {
    box-sizing: border-box;
    user-select: none;
    -webkit-font-smoothing: none;
  }

  body {
    margin: 0;
    padding: 0;
    background-color: var(--bg-color);
    font-family: 'VT323', monospace;
    color: var(--text-color);
    overflow: hidden;
    height: 100vh;
    display: flex;
    justify-content: center;
    align-items: center;
  }

  /* Retro Window Container */
  .window {
    background-color: var(--win-gray);
    border-top: 2px solid var(--win-light);
    border-left: 2px solid var(--win-light);
    border-right: 2px solid var(--win-dark);
    border-bottom: 2px solid var(--win-dark);
    box-shadow: 4px 4px 0px rgba(0,0,0,0.5);
    width: 900px;
    height: 600px;
    display: flex;
    flex-direction: column;
    position: relative;
  }

  /* Title Bar */
  .title-bar {
    background: var(--win-blue);
    padding: 4px 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    color: white;
    font-size: 20px;
    letter-spacing: 1px;
  }
  
  .title-controls {
    display: flex;
    gap: 4px;
    align-items: center;
  }
  
  .mute-btn {
    background: var(--win-gray);
    color: black;
    border: 1px solid var(--win-light);
    border-bottom-color: var(--win-dark);
    border-right-color: var(--win-dark);
    font-size: 14px;
    cursor: pointer;
    padding: 0 4px;
    margin-right: 8px;
    font-family: 'VT323', monospace;
  }

  .title-controls div {
    background: var(--win-gray);
    color: black;
    width: 16px;
    height: 16px;
    text-align: center;
    line-height: 14px;
    border-top: 1px solid var(--win-light);
    border-left: 1px solid var(--win-light);
    border-right: 1px solid var(--win-dark);
    border-bottom: 1px solid var(--win-dark);
    font-size: 14px;
    cursor: pointer;
  }

  /* Main Content Layout */
  .content {
    flex: 1;
    display: flex;
    padding: 10px;
    gap: 10px;
    overflow: hidden;
  }

  /* Section Styles */
  .left-panel {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 10px;
    background: var(--win-gray);
    border: none;
    padding: 0;
  }
  
  .game-view {
    flex: 2;
    background: #e0e0e0;
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    image-rendering: pixelated;
    border: 2px inset var(--win-dark);
    overflow: hidden;
    perspective: 500px; /* For slight depth */
  }

  .right-panel {
    flex: 1.2;
    display: flex;
    flex-direction: column;
    background: var(--win-gray);
    border: none;
    padding: 0;
    gap: 10px;
  }

  /* Stats Box */
  .stats-box {
    background: var(--win-gray);
    border: 2px inset var(--win-dark);
    padding: 10px;
    font-size: 24px;
    text-align: center;
  }

  .fp-count {
    font-size: 32px;
    color: #000080;
    font-weight: bold;
  }

  /* Boss Indicator */
  .boss-radar {
    height: 60px;
    background: #000;
    border: 2px inset var(--win-dark);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #0f0;
    font-size: 20px;
    position: relative;
    overflow: hidden;
  }

  .boss-radar.warning {
    background: #550;
    color: #ff0;
    animation: pulse 0.5s infinite;
  }

  .boss-radar.danger {
    background: #500;
    color: #fff;
    animation: shake 0.2s infinite;
  }

  /* The Big Button */
  .work-button {
    width: 160px;
    height: 60px;
    background: var(--win-gray);
    border-top: 4px solid var(--win-light);
    border-left: 4px solid var(--win-light);
    border-right: 4px solid var(--win-dark);
    border-bottom: 4px solid var(--win-dark);
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    position: absolute;
    bottom: 20px;
    transition: transform 0.05s;
    outline: none;
    gap: 10px;
    z-index: 50;
  }

  .work-button:active {
    transform: translateY(4px);
    border-top: 4px solid var(--win-dark);
    border-left: 4px solid var(--win-dark);
    border-right: 4px solid var(--win-light);
    border-bottom: 4px solid var(--win-light);
  }
  
  .work-button-text {
    font-size: 24px;
    font-weight: bold;
  }

  /* Shop List */
  .shop-list {
    flex: 1;
    overflow-y: auto;
    border: 2px inset var(--win-dark);
    background: #fff;
    padding: 4px;
  }

  .shop-header {
    background: var(--win-blue);
    color: white;
    padding: 4px;
    text-align: center;
    margin-bottom: 4px;
  }

  .upgrade-item {
    display: flex;
    align-items: center;
    background: var(--win-gray);
    border: 2px solid;
    border-color: var(--win-light) var(--win-dark) var(--win-dark) var(--win-light);
    padding: 6px;
    margin-bottom: 6px;
    cursor: pointer;
    transition: background 0.1s;
  }

  .upgrade-item:hover {
    background: #dcdcdc;
  }
  
  .upgrade-item.disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .upgrade-icon {
    font-size: 24px;
    width: 40px;
    text-align: center;
  }

  .upgrade-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding-left: 8px;
  }

  .upgrade-name {
    font-weight: bold;
    font-size: 18px;
  }
  
  .upgrade-cost {
    color: #b22222;
    font-size: 16px;
  }
  
  .upgrade-count {
    background: #000;
    color: #0f0;
    padding: 2px 6px;
    font-size: 16px;
    min-width: 30px;
    text-align: center;
  }

  /* Floating Text Animation */
  .floating-text {
    position: absolute;
    color: #008000;
    font-weight: bold;
    font-size: 24px;
    pointer-events: none;
    animation: floatUp 1s ease-out forwards;
    text-shadow: 1px 1px 0 #fff;
    z-index: 60;
  }
  
  .floating-text.penalty {
    color: #ff0000;
  }

  @keyframes floatUp {
    0% { transform: translateY(0); opacity: 1; }
    100% { transform: translateY(-50px); opacity: 0; }
  }

  @keyframes pulse {
    0% { background: #550; }
    50% { background: #aa0; }
    100% { background: #550; }
  }

  @keyframes shake {
    0% { transform: translate(1px, 1px) rotate(0deg); }
    10% { transform: translate(-1px, -2px) rotate(-1deg); }
    20% { transform: translate(-3px, 0px) rotate(1deg); }
    30% { transform: translate(3px, 2px) rotate(0deg); }
    40% { transform: translate(1px, -1px) rotate(1deg); }
    50% { transform: translate(-1px, 2px) rotate(-1deg); }
    60% { transform: translate(-3px, 1px) rotate(0deg); }
    70% { transform: translate(3px, 1px) rotate(-1deg); }
    80% { transform: translate(-1px, -1px) rotate(1deg); }
    90% { transform: translate(1px, 2px) rotate(0deg); }
    100% { transform: translate(1px, -2px) rotate(-1deg); }
  }

  /* --- NEW & IMPROVED PIXEL SCENE CSS --- */
  .office-scene {
    position: relative;
    width: 100%;
    height: 100%;
    margin-bottom: 60px;
    background-color: #f0f0f0;
    border-bottom: 8px solid #a0a0a0;
    overflow: hidden;
  }

  /* Office Elements */
  .wall {
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 150px;
    background: #d8d8d8;
    border-bottom: 4px solid #b0b0b0;
    z-index: 1;
  }
  
  .window-view {
    position: absolute;
    top: 30px;
    left: 40px;
    width: 80px;
    height: 80px;
    background: #87ceeb; /* Sky */
    border: 4px solid #fff;
    box-shadow: 2px 2px 0 #bbb;
  }
  
  .window-view::after {
    content: '';
    position: absolute;
    bottom: 0; left: 0; right: 0; top: 60%;
    background: #fff; /* Clouds/Buildings abstract */
    opacity: 0.5;
  }
  
  .plant {
    position: absolute;
    bottom: 120px;
    left: 20px;
    width: 40px;
    height: 80px;
    z-index: 5;
  }
  .plant-pot {
    position: absolute;
    bottom: 0; left: 5px; right: 5px; height: 30px;
    background: #8b4513;
    border: 2px solid #5d2906;
  }
  .plant-leaves {
    position: absolute;
    bottom: 30px; left: -10px; right: -10px; top: -10px;
    background: #228b22;
    border-radius: 50%;
  }

  .cubicle-wall {
    position: absolute;
    bottom: 150px;
    left: 150px;
    width: 20px;
    height: 120px;
    background: #a9a9a9;
    border: 2px solid #808080;
    z-index: 2;
  }

  .desk {
    position: absolute;
    bottom: 50px;
    left: 80px;
    width: 240px;
    height: 110px;
    background: #c19a6b;
    border: 4px solid #8b4513;
    z-index: 10;
    box-shadow: 5px 5px 0 rgba(0,0,0,0.1);
  }
  
  /* Desk details */
  .desk-drawer {
    position: absolute;
    right: 10px;
    top: 10px;
    width: 60px;
    height: 25px;
    background: #a0522d;
    border: 1px solid #5d2906;
  }
  
  .coffee-mug {
    position: absolute;
    top: -20px;
    left: 20px;
    width: 15px;
    height: 20px;
    background: #fff;
    border: 1px solid #ccc;
    z-index: 15;
  }
  .coffee-steam {
    position: absolute;
    top: -35px;
    left: 22px;
    width: 10px;
    height: 10px;
    content: '~';
    color: #999;
    animation: steam 2s infinite linear;
  }
  @keyframes steam {
    0% { transform: translateY(0); opacity: 1; }
    100% { transform: translateY(-10px); opacity: 0; }
  }

  .computer {
    position: absolute;
    bottom: 160px;
    right: 140px; /* On desk */
    width: 90px;
    height: 80px;
    background: #e0e0e0;
    border: 4px solid #a9a9a9;
    z-index: 15;
  }
  
  .computer-stand {
    position: absolute;
    bottom: -10px;
    left: 30px;
    width: 30px;
    height: 10px;
    background: #a9a9a9;
  }
  
  .screen-content {
    position: absolute;
    top: 8px; left: 8px; right: 8px; bottom: 15px;
    z-index: 16;
    background: #000080; 
    overflow: hidden;
  }
  
  .screen-text {
    color: #0f0;
    font-size: 8px;
    font-family: monospace;
    white-space: pre-wrap;
    animation: scrollText 5s linear infinite;
  }
  
  .chair {
    position: absolute;
    bottom: 60px;
    left: 140px;
    width: 60px;
    height: 80px;
    z-index: 11;
  }
  .chair-back {
    position: absolute;
    top: 0; left: 10px; width: 40px; height: 60px;
    background: #444;
    border-radius: 4px;
  }
  .chair-seat {
    position: absolute;
    bottom: 20px; left: 0; width: 60px; height: 10px;
    background: #444;
  }
  .chair-leg {
    position: absolute;
    bottom: 0; left: 25px; width: 10px; height: 20px;
    background: #222;
  }

  /* Player Character */
  .char-body {
    position: absolute;
    bottom: 80px; /* Sitting height */
    left: 150px;
    width: 40px;
    height: 60px;
    background: #fff; /* Shirt */
    border: 2px solid #000;
    z-index: 12;
    transition: all 0.2s;
  }
  
  .char-tie {
    position: absolute;
    top: 20px; left: 15px; width: 10px; height: 30px;
    background: #ff0000;
  }

  .char-head {
    position: absolute;
    top: -35px;
    left: -5px;
    width: 50px;
    height: 50px;
    background: #ffccaa;
    border: 3px solid #000;
  }
  
  /* Hair */
  .char-head::before {
    content: '';
    position: absolute;
    top: -5px; left: -5px; right: -5px; height: 20px;
    background: #000;
  }
  
  .char-eye {
    position: absolute;
    top: 20px;
    width: 6px;
    height: 6px;
    background: #000;
  }
  .char-eye.left { left: 10px; }
  .char-eye.right { right: 25px; }

  .char-arm {
    position: absolute;
    top: 20px;
    right: -15px;
    width: 35px;
    height: 10px;
    background: #fff;
    border: 2px solid #000;
    transform-origin: left center;
    transition: all 0.2s;
    transform: rotate(20deg); /* Typing posture default */
  }
  
  /* Boss Character */
  .boss-figure {
    position: absolute;
    bottom: 40px;
    right: -120px; /* Start off screen */
    width: 70px;
    height: 190px;
    z-index: 20;
    transition: right 2s ease-in-out;
  }
  
  /* Boss States */
  .boss-figure.safe {
    right: -150px;
  }
  .boss-figure.warning {
    right: 20px; /* Peeking/Walking in */
    animation: bossWalk 0.5s infinite alternate;
  }
  .boss-figure.watching {
    right: 100px; /* Right next to player */
    transition: right 0.5s ease-out; /* Fast approach */
  }

  .boss-suit {
    width: 100%;
    height: 100%;
    background: #222;
    position: relative;
    border: 2px solid #000;
  }
  
  .boss-head {
    position: absolute;
    top: -50px;
    left: 10px;
    width: 50px;
    height: 60px;
    background: #ffccaa;
    border: 2px solid #000;
  }
  .boss-head::before { /* Hair */
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0; height: 15px;
    background: #555;
  }
  
  .boss-eye {
    position: absolute;
    top: 25px;
    width: 8px;
    height: 4px;
    background: #000;
  }
  .boss-eye.left { left: 10px; }
  .boss-eye.right { right: 30px; }
  
  .boss-figure.watching .boss-eye {
    background: #f00; /* Angry eyes */
    box-shadow: 0 0 5px #f00;
  }

  @keyframes bossWalk {
    0% { transform: translateY(0); }
    100% { transform: translateY(-5px); }
  }

  /* Actions */
  .scene-drink .char-arm {
    transform: rotate(-110deg);
    background: #87ceeb;
  }
  .scene-eat .char-arm {
     transform: rotate(-100deg);
     background: #d2691e;
  }
  .scene-phone .char-arm {
     transform: rotate(-80deg);
     background: #333;
  }
  .scene-sleep .char-head {
    transform: rotate(20deg) translateY(10px);
  }
  .scene-sleep .char-eye {
    height: 2px; top: 25px;
  }
  .zzz {
    position: absolute;
    top: -60px;
    left: 160px;
    font-size: 24px;
    color: blue;
    opacity: 0;
  }
  .scene-sleep .zzz {
    animation: zzz 2s infinite;
  }
  
  .scene-toilet .char-body,
  .scene-toilet .char-head,
  .scene-toilet .char-arm {
    opacity: 0.3; /* Ghostly/Gone */
  }
  
  .scene-toilet::after {
    content: 'IN RESTROOM';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    font-size: 40px;
    color: #555;
    background: #fff;
    padding: 10px;
    border: 4px solid #000;
    z-index: 100;
  }

  @keyframes scrollText {
    from { transform: translateY(100%); }
    to { transform: translateY(-100%); }
  }
  
  @keyframes zzz {
    0% { transform: translateY(0) translateX(0); opacity: 0; }
    50% { opacity: 1; }
    100% { transform: translateY(-30px) translateX(20px); opacity: 0; }
  }

  .boss-overlay {
    position: absolute;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(255, 0, 0, 0.1);
    display: flex;
    justify-content: center;
    align-items: center;
    pointer-events: none;
    z-index: 40;
  }

  .game-over-overlay {
    position: absolute;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(0, 0, 0, 0.9);
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    z-index: 100;
    color: #ff0000;
    font-family: 'VT323', monospace;
  }

  .game-over-title {
    font-size: 64px;
    margin-bottom: 20px;
    text-transform: uppercase;
    text-shadow: 2px 2px #fff;
  }
  
  .game-over-desc {
    font-size: 24px;
    color: #fff;
    margin-bottom: 40px;
  }
  
  .restart-btn {
    padding: 10px 20px;
    font-size: 24px;
    background: #fff;
    color: #000;
    border: 4px solid #fff;
    cursor: pointer;
    font-family: 'VT323', monospace;
  }
  
  .restart-btn:hover {
    background: #000;
    color: #fff;
  }

  .logs {
    height: 100px;
    background: #000;
    color: #0f0;
    padding: 5px;
    font-size: 16px;
    overflow-y: auto;
    border: 2px inset var(--win-dark);
    font-family: monospace;
    margin-top: 10px;
  }
  
  .log-entry {
    margin: 2px 0;
  }
`;

// --- Components ---

const OfficeScene = ({ state, bossState }) => {
  return (
    <div className={`office-scene scene-${state}`}>
      {/* Wall & Window */}
      <div className="wall">
        <div className="window-view"></div>
      </div>
      <div className="plant">
        <div className="plant-leaves"></div>
        <div className="plant-pot"></div>
      </div>
      
      {/* Furniture */}
      <div className="cubicle-wall"></div>
      <div className="chair">
        <div className="chair-back"></div>
        <div className="chair-seat"></div>
        <div className="chair-leg"></div>
      </div>

      <div className="desk">
         <div className="desk-drawer"></div>
      </div>
      
      <div className="coffee-mug"></div>
      <div className="coffee-steam">~</div>

      <div className="computer">
        <div className="screen-content">
          <div className="screen-text">
            {`import os\nwhile True:\n  slack()`}
          </div>
        </div>
        <div className="computer-stand"></div>
      </div>
      
      {/* Player Character */}
      <div className="char-body">
        <div className="char-tie"></div>
        <div className="char-head">
          <div className="char-eye left"></div>
          <div className="char-eye right"></div>
        </div>
        <div className="char-arm"></div>
      </div>
      
      {/* Effects */}
      <div className="zzz">Zzz...</div>
      
      {/* BOSS */}
      <div className={`boss-figure ${bossState.toLowerCase()}`}>
        <div className="boss-suit">
           <div className="boss-head">
             <div className="boss-eye left"></div>
             <div className="boss-eye right"></div>
           </div>
        </div>
      </div>
    </div>
  );
};

const Game = () => {
  // Game State
  const [fishPoints, setFishPoints] = useState(0);
  const [upgrades, setUpgrades] = useState({}); // { id: count }
  const [clickUpgrades, setClickUpgrades] = useState({}); // { id: count }
  
  // Audio State
  const [isMuted, setIsMuted] = useState(false);
  const audioIntervalRef = useRef<any>(null);
  
  // Character State: 'idle', 'drink', 'eat', 'phone', 'sleep', 'toilet'
  const [charState, setCharState] = useState('idle');
  const actionTimeoutRef = useRef<any>(null);
  
  // Game Flow
  const [isGameOver, setIsGameOver] = useState(false);
  
  // Boss State: 'SAFE' | 'WARNING' | 'WATCHING'
  const [bossState, setBossState] = useState('SAFE');
  const [bossTimer, setBossTimer] = useState(0);
  
  // Visuals
  const [floatingTexts, setFloatingTexts] = useState<any[]>([]);
  const [logs, setLogs] = useState(['欢迎来到摸鱼大亨。小心老板！']);
  
  // Refs for loop
  const fpRef = useRef(fishPoints);
  fpRef.current = fishPoints;
  const bossStateRef = useRef(bossState);
  bossStateRef.current = bossState;
  const logsRef = useRef(logs);
  logsRef.current = logs;
  const upgradesRef = useRef(upgrades);
  upgradesRef.current = upgrades;

  // Helpers
  const addLog = (msg: string) => {
    const newLogs = [msg, ...logsRef.current].slice(0, 50);
    setLogs(newLogs);
  };

  const calculatePassiveIncome = (upgradesMap: any) => {
    let income = 0;
    UPGRADES_LIST.forEach(u => {
      const count = upgradesMap[u.id] || 0;
      income += count * u.baseIncome;
    });
    return income;
  };

  const getPassiveIncome = useCallback(() => {
    let income = calculatePassiveIncome(upgrades);
    // Boss penalty
    if (bossStateRef.current === 'WATCHING') {
      income = Math.floor(income / 2);
    }
    return income;
  }, [upgrades]);

  const getClickPower = useCallback(() => {
    let power = 1; // Base power
    CLICK_UPGRADES.forEach(u => {
      const count = clickUpgrades[u.id] || 0;
      power += count * u.power;
    });
    return power;
  }, [clickUpgrades]);

  // Audio Sequencer for BGM
  useEffect(() => {
    // Basic 8-bit loop sequencer
    let beat = 0;
    
    // SAFE MELODY (C Majorish, Slow)
    const safeNotes = [261.63, 0, 329.63, 0, 392.00, 0, 523.25, 0]; 
    
    const playSequencerStep = () => {
      if (isGameOver) return;
      
      const current = bossStateRef.current;
      
      if (current === 'SAFE') {
         // Play every 400ms approx (handled by interval)
         const note = safeNotes[beat % safeNotes.length];
         if (note > 0) AudioEngine.playMusicNote(note, 0.05);
         beat++;
      } else if (current === 'WARNING') {
         // Play tense beat
         AudioEngine.playWarningBeat();
      } else if (current === 'WATCHING') {
         // High intense alarm
         AudioEngine.playDangerAlarm();
      }
    };

    // Dynamic Interval based on state? 
    // Easier: fixed interval, different logic.
    // Let's use a 400ms base clock.
    const baseClock = setInterval(playSequencerStep, 400);
    audioIntervalRef.current = baseClock;

    return () => clearInterval(baseClock);
  }, [isGameOver]);

  // Main Game Loop
  useEffect(() => {
    const interval = setInterval(() => {
      if (isGameOver) return;

      // 1. Passive Income
      const currentIncome = calculatePassiveIncome(upgradesRef.current);
      let appliedIncome = currentIncome;
      
      if (bossStateRef.current === 'WATCHING') {
        appliedIncome = Math.floor(currentIncome / 2);
      }

      if (appliedIncome > 0) {
        setFishPoints(prev => prev + appliedIncome);
      }

      // 2. Boss Logic
      setBossTimer(prev => {
        const next = prev - 1;
        if (next <= 0) {
          const current = bossStateRef.current;
          if (current === 'SAFE') {
             setBossState('WARNING');
             addLog('⚠️ 脚步声...！');
             return 4; // Warning duration 
          } else if (current === 'WARNING') {
             setBossState('WATCHING');
             addLog('👁️ 老板看着你！');
             return 6; // Watching duration
          } else if (current === 'WATCHING') {
             setBossState('SAFE');
             addLog('✅ 安全了。');
             return Math.floor(Math.random() * 10) + 8; // Random safe time
          }
        }
        return next;
      });

    }, 1000);

    return () => clearInterval(interval);
  }, [isGameOver]); 

  const handleSlack = (e: React.MouseEvent) => {
    e.preventDefault(); 
    
    // Init Audio Context on first interaction
    AudioEngine.init();
    AudioEngine.resume();

    if (isGameOver) return;
    
    // DEATH LOGIC
    if (bossState === 'WATCHING') {
      setIsGameOver(true);
      AudioEngine.playGameOver();
      addLog(`❌ 被开除了！游戏结束！`);
      return;
    }

    AudioEngine.playClick();

    const power = getClickPower();
    setFishPoints(prev => prev + power);
    
    // Button Visual feedback
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left + (Math.random() * 40 - 20);
    const y = e.clientY - rect.top + (Math.random() * 40 - 20);
    spawnFloatingText(x, y, `+${power}`);
  };

  const spawnFloatingText = (x: number, y: number, text: string, isPenalty = false) => {
    const id = Date.now() + Math.random();
    setFloatingTexts(prev => [...prev, { id, x, y, text, isPenalty }]);
    setTimeout(() => {
      setFloatingTexts(prev => prev.filter((ft:any) => ft.id !== id));
    }, 1000);
  };

  // Buy Handler
  const buyUpgrade = (item: any, isClickUpgrade = false) => {
    if (isGameOver) return;
    AudioEngine.init(); 
    
    const currentCount = isClickUpgrade ? (clickUpgrades[item.id] || 0) : (upgrades[item.id] || 0);
    const cost = Math.floor(item.baseCost * Math.pow(1.15, currentCount));
    
    if (fishPoints >= cost) {
      AudioEngine.playBuy();
      setFishPoints(prev => prev - cost);
      if (isClickUpgrade) {
        setClickUpgrades(prev => ({ ...prev, [item.id]: currentCount + 1 }));
      } else {
        setUpgrades(prev => ({ ...prev, [item.id]: currentCount + 1 }));
        
        // Trigger Action Animation
        if (item.action) {
           triggerCharAction(item.action);
        }
      }
      addLog(`🛒 ${item.name}`);
    } else {
      addLog(`❌ 穷！买不起 ${item.name}`);
    }
  };
  
  const triggerCharAction = (action: string) => {
    setCharState(action);
    if (actionTimeoutRef.current) clearTimeout(actionTimeoutRef.current);
    
    actionTimeoutRef.current = setTimeout(() => {
      setCharState('idle');
    }, 2000); // Animation duration
  };

  const restartGame = () => {
    setFishPoints(0);
    setUpgrades({});
    setClickUpgrades({});
    setBossState('SAFE');
    setBossTimer(0);
    setLogs(['新工作，新开始。不要被抓到！']);
    setIsGameOver(false);
    setCharState('idle');
    AudioEngine.init();
    AudioEngine.resume();
  };
  
  const toggleMute = () => {
    const muted = AudioEngine.toggleMute();
    setIsMuted(muted);
  }

  // Button animation handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!isGameOver) e.currentTarget.style.transform = "scale(0.95) translateY(4px)";
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!isGameOver) e.currentTarget.style.transform = "scale(1)";
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!isGameOver) e.currentTarget.style.transform = "scale(1)";
  };

  return (
    <>
      <style>{styles}</style>
      <div className="window">
        <div className="title-bar">
          <span>Work Slacker Tycoon - 摸鱼大亨.exe</span>
          <div className="title-controls">
            <button className="mute-btn" onClick={toggleMute}>
              {isMuted ? 'SOUND: OFF' : 'SOUND: ON'}
            </button>
            <div>_</div>
            <div>X</div>
          </div>
        </div>

        <div className="content">
          {/* Left Panel: Stats & Upgrades */}
          <div className="left-panel">
            <div className="stats-box">
              <div>Fish Points</div>
              <div className="fp-count">{fishPoints.toLocaleString()} FP</div>
              <div style={{fontSize: '16px', marginTop: '5px', color: '#555'}}>
                 {getPassiveIncome()}/sec | Click: {getClickPower()}
              </div>
            </div>
            
            <div className="shop-list">
               <div className="shop-header">摸鱼神器 (Passive)</div>
               {UPGRADES_LIST.map(item => {
                 const count = upgrades[item.id] || 0;
                 const cost = Math.floor(item.baseCost * Math.pow(1.15, count));
                 const canAfford = fishPoints >= cost;
                 
                 return (
                   <div 
                      key={item.id} 
                      className={`upgrade-item ${!canAfford ? 'disabled' : ''}`}
                      onClick={() => buyUpgrade(item)}
                   >
                     <div className="upgrade-icon">{item.icon}</div>
                     <div className="upgrade-info">
                       <div className="upgrade-name">{item.name}</div>
                       <div className="upgrade-cost">Cost: {cost} FP</div>
                       <div style={{fontSize: '12px', color: '#666'}}>{item.desc}</div>
                     </div>
                     <div className="upgrade-count">{count}</div>
                   </div>
                   );
               })}
            </div>
          </div>

          {/* Center: Game View */}
          <div className="game-view">
             {bossState === 'WATCHING' && !isGameOver && (
               <div className="boss-overlay"></div>
             )}
             
             {isGameOver && (
               <div className="game-over-overlay">
                 <div className="game-over-title">YOU ARE FIRED</div>
                 <div className="game-over-desc">被老板抓了个现行！你的职业生涯结束了。</div>
                 <button className="restart-btn" onClick={restartGame}>重新投简历 (Restart)</button>
               </div>
             )}
             
             <OfficeScene state={charState} bossState={bossState} />

             <button 
                className="work-button" 
                onClick={handleSlack}
                onMouseDown={handleMouseDown}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseLeave}
                disabled={isGameOver}
             >
                <div className="work-button-icon">🐟</div>
                <div className="work-button-text">摸鱼 (SLACK)</div>
                {floatingTexts.map((ft:any) => (
                  <div 
                    key={ft.id} 
                    className={`floating-text ${ft.isPenalty ? 'penalty' : ''}`}
                    style={{ left: ft.x, top: ft.y }}
                  >
                    {ft.text}
                  </div>
                ))}
             </button>
          </div>

          {/* Right Panel: Boss Radar & Click Upgrades & Logs */}
          <div className="right-panel">
             <div className={`boss-radar ${bossState === 'WARNING' ? 'warning' : ''} ${bossState === 'WATCHING' ? 'danger' : ''}`}>
                {bossState === 'SAFE' && '老板: 不在 (Safe)'}
                {bossState === 'WARNING' && '老板: 接近中! (Warning)'}
                {bossState === 'WATCHING' && '老板: 盯着你! (DANGER)'}
             </div>

             <div className="shop-list" style={{flex: 1}}>
                <div className="shop-header">装备升级 (Click)</div>
                {CLICK_UPGRADES.map(item => {
                   const count = clickUpgrades[item.id] || 0;
                   const cost = Math.floor(item.baseCost * Math.pow(1.15, count));
                   const canAfford = fishPoints >= cost;
                   
                   return (
                     <div 
                        key={item.id} 
                        className={`upgrade-item ${!canAfford ? 'disabled' : ''}`}
                        onClick={() => buyUpgrade(item, true)}
                     >
                       <div className="upgrade-icon">{item.icon}</div>
                       <div className="upgrade-info">
                         <div className="upgrade-name">{item.name}</div>
                         <div className="upgrade-cost">Cost: {cost} FP</div>
                         <div style={{fontSize: '12px', color: '#666'}}>{item.desc}</div>
                       </div>
                       <div className="upgrade-count">{count}</div>
                     </div>
                   );
                })}
             </div>

             <div className="logs">
               {logs.map((log, i) => (
                 <div key={i} className="log-entry">> {log}</div>
               ))}
             </div>
          </div>
        </div>
      </div>
    </>
  );
};

const rootElement = document.getElementById('root');
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(<Game />);
}