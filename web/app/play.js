// 剧本推进器。
//
// 主循环只管画地形，这里管「走到哪一步、该让玩家看到什么」。
// 玩家不按时间轴拖，而是读完一段就选一个方向，选完看真实历史。
//
// 选择不改变历史。它只是让玩家停在那一刻，替自己判断一次。
//
// 和上一版的区别：选完之后先让队伍在地图上真的走一遍，
// 走完才揭晓历史。玩家因此有了「我的队伍在动」的感觉。

import { SCRIPT } from './script.js?v=1';
import { PERSPECTIVES, getViewText } from './perspectives.js?v=1';
import { applyCost } from './resources.js?v=1';
import { startPressure, stopPressure, hasTimeLimit } from './pressure.js?v=1';
import { showEnding } from './ending.js?v=1';
import { getBranch } from './branches.js?v=1';
import { getDailyDetail } from './details.js?v=1';
import { getHistoricalBackground } from './background.js?v=1';
import { getCitation } from './citations.js?v=1';
import { getDocument } from './documents.js?v=1';
import { getPerson } from './people.js?v=1';
import { getEvaluation } from './evaluation.js?v=1';
import { getStatistics } from './statistics.js?v=1';
import { getComparison } from './comparison.js?v=1';
import { getImpact } from './impact.js?v=1';
import { getSignificance } from './significance.js?v=1';
import { getLesson } from './lessons.js?v=1';
import { getInspiration } from './inspiration.js?v=1';
import { getReflection } from './reflection.js?v=1';
import { getDialogue } from './dialogue.js?v=1';
import { getScene } from './scenes.js?v=1';
import { getAtmosphere } from './atmosphere.js?v=1';
import { getEmotion } from './emotion.js?v=1';
import { getPsychology } from './psychology.js?v=1';
import { getSociety } from './society.js?v=1';
import { getPolitics } from './politics.js?v=1';
import { getEconomy } from './economy.js?v=1';
import { getCulture } from './culture.js?v=1';
import { getMilitary } from './military.js?v=1';
import { getGeography } from './geography.js?v=1';
import { getClimate } from './climate.js?v=1';
import { getTerrain } from './terrain.js?v=1';
import { getRivers } from './rivers.js?v=1';
import { getRoads } from './roads.js?v=1';
import { getBridges } from './bridges.js?v=1';
import { getVillages } from './villages.js?v=1';
import { getPopulation } from './population.js?v=1';
import { getEthnic } from './ethnic.js?v=1';
import { getReligion } from './religion.js?v=1';
import { getLanguage } from './language.js?v=1';
import { getEducation } from './education.js?v=1';
import { getMedical } from './medical.js?v=1';
import { getTransport } from './transport.js?v=1';
import { getCommunication } from './communication.js?v=1';
import { getMedia } from './media.js?v=1';
import { getArt } from './art.js?v=1';
import { getLiterature } from './literature.js?v=1';
import { getMusic } from './music.js?v=1';
import { getDance } from './dance.js?v=1';
import { getDrama } from './drama.js?v=1';
import { playChoice, playMarch, playWater, playEnding, playMarchTerrain, playWaterRiver, playBattle } from './audio.js?v=1';

const root = document.getElementById('play');
const eyebrow = document.getElementById('play-eyebrow');
const title = document.getElementById('play-title');
const body = document.getElementById('play-body');
const choices = document.getElementById('play-choices');
const progress = document.getElementById('play-progress');
const hint = document.getElementById('play-hint');

// 当前走到剧本第几段，以及这一段处于什么状态。
let index = 0;
let phase = 'scene';      // scene | marching | result
let picked = null;
let onAdvance = () => {};
let onJourney = () => {};

export function initPlay(advance, journey) {
  onAdvance = advance;
  onJourney = journey;
  show();

  // 空格：读完继续。有选项时不动，必须点选。
  addEventListener('keydown', (event) => {
    if (event.code !== 'Space') return;
    event.preventDefault();
    if (phase === 'result') {
      next();
    } else if (phase === 'scene' && SCRIPT[index].choices.length === 1) {
      choose(0);
    }
  });
}

function show() {
  const step = SCRIPT[index];
  picked = null;
  phase = 'scene';

  eyebrow.textContent = `${step.place} · ${step.date}`;
  title.textContent = step.title;

  body.innerHTML = '';

  // 显示历史背景：每一天都有具体的背景、影响、意义
  const background = getHistoricalBackground(step.day);
  if (background) {
    const bgEl = document.createElement('p');
    bgEl.className = 'historical-background';
    bgEl.textContent = background.background;
    body.appendChild(bgEl);

    const impactEl = document.createElement('p');
    impactEl.className = 'historical-impact';
    impactEl.textContent = '影响：' + background.impact;
    body.appendChild(impactEl);

    const sigEl = document.createElement('p');
    sigEl.className = 'historical-significance';
    sigEl.textContent = '意义：' + background.significance;
    body.appendChild(sigEl);
  }

  // 显示历史戏剧：每一天都有具体的戏剧背景、戏剧环境、戏剧影响
  const drama = getDrama(step.day);
  if (drama) {
    const dramaEl = document.createElement('p');
    dramaEl.className = 'drama';
    dramaEl.textContent = '戏剧：' + drama.background;
    body.appendChild(dramaEl);
  }

  // 显示历史舞蹈：每一天都有具体的舞蹈背景、舞蹈环境、舞蹈影响
  const dance = getDance(step.day);
  if (dance) {
    const danceEl = document.createElement('p');
    danceEl.className = 'dance';
    danceEl.textContent = '舞蹈：' + dance.background;
    body.appendChild(danceEl);
  }

  // 显示历史音乐：每一天都有具体的音乐背景、音乐环境、音乐影响
  const music = getMusic(step.day);
  if (music) {
    const musicEl = document.createElement('p');
    musicEl.className = 'music';
    musicEl.textContent = '音乐：' + music.background;
    body.appendChild(musicEl);
  }

  // 显示历史文学：每一天都有具体的文学背景、文学环境、文学影响
  const literature = getLiterature(step.day);
  if (literature) {
    const litEl = document.createElement('p');
    litEl.className = 'literature';
    litEl.textContent = '文学：' + literature.background;
    body.appendChild(litEl);
  }

  // 显示历史艺术：每一天都有具体的艺术背景、艺术环境、艺术影响
  const art = getArt(step.day);
  if (art) {
    const artEl = document.createElement('p');
    artEl.className = 'art';
    artEl.textContent = '艺术：' + art.background;
    body.appendChild(artEl);
  }

  // 显示历史媒体：每一天都有具体的媒体背景、媒体环境、媒体影响
  const media = getMedia(step.day);
  if (media) {
    const mediaEl = document.createElement('p');
    mediaEl.className = 'media';
    mediaEl.textContent = '媒体：' + media.background;
    body.appendChild(mediaEl);
  }

  // 显示历史通信：每一天都有具体的通信背景、通信环境、通信影响
  const communication = getCommunication(step.day);
  if (communication) {
    const commEl = document.createElement('p');
    commEl.className = 'communication';
    commEl.textContent = '通信：' + communication.background;
    body.appendChild(commEl);
  }

  // 显示历史交通：每一天都有具体的交通背景、交通环境、交通影响
  const transport = getTransport(step.day);
  if (transport) {
    const transEl = document.createElement('p');
    transEl.className = 'transport';
    transEl.textContent = '交通：' + transport.background;
    body.appendChild(transEl);
  }

  // 显示历史医疗：每一天都有具体的医疗背景、医疗环境、医疗影响
  const medical = getMedical(step.day);
  if (medical) {
    const medEl = document.createElement('p');
    medEl.className = 'medical';
    medEl.textContent = '医疗：' + medical.background;
    body.appendChild(medEl);
  }

  // 显示历史教育：每一天都有具体的教育背景、教育环境、教育影响
  const education = getEducation(step.day);
  if (education) {
    const eduEl = document.createElement('p');
    eduEl.className = 'education';
    eduEl.textContent = '教育：' + education.background;
    body.appendChild(eduEl);
  }

  // 显示历史语言：每一天都有具体的语言背景、语言环境、语言影响
  const language = getLanguage(step.day);
  if (language) {
    const langEl = document.createElement('p');
    langEl.className = 'language';
    langEl.textContent = '语言：' + language.background;
    body.appendChild(langEl);
  }

  // 显示历史宗教：每一天都有具体的宗教背景、宗教环境、宗教影响
  const religion = getReligion(step.day);
  if (religion) {
    const relEl = document.createElement('p');
    relEl.className = 'religion';
    relEl.textContent = '宗教：' + religion.background;
    body.appendChild(relEl);
  }

  // 显示历史民族：每一天都有具体的民族背景、民族环境、民族影响
  const ethnic = getEthnic(step.day);
  if (ethnic) {
    const ethEl = document.createElement('p');
    ethEl.className = 'ethnic';
    ethEl.textContent = '民族：' + ethnic.background;
    body.appendChild(ethEl);
  }

  // 显示历史人口：每一天都有具体的人口背景、人口环境、人口影响
  const population = getPopulation(step.day);
  if (population) {
    const popEl = document.createElement('p');
    popEl.className = 'population';
    popEl.textContent = '人口：' + population.background;
    body.appendChild(popEl);
  }

  // 显示历史村庄：每一天都有具体的村庄背景、村庄环境、村庄影响
  const villages = getVillages(step.day);
  if (villages) {
    const villageEl = document.createElement('p');
    villageEl.className = 'villages';
    villageEl.textContent = '村庄：' + villages.background;
    body.appendChild(villageEl);
  }

  // 显示历史桥梁：每一天都有具体的桥梁背景、桥梁环境、桥梁影响
  const bridges = getBridges(step.day);
  if (bridges) {
    const bridgeEl = document.createElement('p');
    bridgeEl.className = 'bridges';
    bridgeEl.textContent = '桥梁：' + bridges.background;
    body.appendChild(bridgeEl);
  }

  // 显示历史道路：每一天都有具体的道路背景、道路环境、道路影响
  const roads = getRoads(step.day);
  if (roads) {
    const roadEl = document.createElement('p');
    roadEl.className = 'roads';
    roadEl.textContent = '道路：' + roads.background;
    body.appendChild(roadEl);
  }

  // 显示历史河流：每一天都有具体的河流背景、河流环境、河流影响
  const rivers = getRivers(step.day);
  if (rivers) {
    const rivEl = document.createElement('p');
    rivEl.className = 'rivers';
    rivEl.textContent = '河流：' + rivers.background;
    body.appendChild(rivEl);
  }

  // 显示历史地形：每一天都有具体的地形背景、地形环境、地形影响
  const terrain = getTerrain(step.day);
  if (terrain) {
    const terEl = document.createElement('p');
    terEl.className = 'terrain';
    terEl.textContent = '地形：' + terrain.background;
    body.appendChild(terEl);
  }

  // 显示历史气候：每一天都有具体的气候背景、气候环境、气候影响
  const climate = getClimate(step.day);
  if (climate) {
    const cliEl = document.createElement('p');
    cliEl.className = 'climate';
    cliEl.textContent = '气候：' + climate.background;
    body.appendChild(cliEl);
  }

  // 显示历史地理：每一天都有具体的地理背景、地理环境、地理影响
  const geography = getGeography(step.day);
  if (geography) {
    const geoEl = document.createElement('p');
    geoEl.className = 'geography';
    geoEl.textContent = '地理：' + geography.background;
    body.appendChild(geoEl);
  }

  // 显示历史军事：每一天都有具体的军事背景、军事环境、军事影响
  const military = getMilitary(step.day);
  if (military) {
    const milEl = document.createElement('p');
    milEl.className = 'military';
    milEl.textContent = '军事：' + military.background;
    body.appendChild(milEl);
  }

  // 显示历史文化：每一天都有具体的文化背景、文化环境、文化影响
  const culture = getCulture(step.day);
  if (culture) {
    const culEl = document.createElement('p');
    culEl.className = 'culture';
    culEl.textContent = '文化：' + culture.background;
    body.appendChild(culEl);
  }

  // 显示历史经济：每一天都有具体的经济背景、经济环境、经济影响
  const economy = getEconomy(step.day);
  if (economy) {
    const ecoEl = document.createElement('p');
    ecoEl.className = 'economy';
    ecoEl.textContent = '经济：' + economy.background;
    body.appendChild(ecoEl);
  }

  // 显示历史政治：每一天都有具体的政治背景、政治环境、政治影响
  const politics = getPolitics(step.day);
  if (politics) {
    const polEl = document.createElement('p');
    polEl.className = 'politics';
    polEl.textContent = '政治：' + politics.background;
    body.appendChild(polEl);
  }

  // 显示历史社会：每一天都有具体的社会背景、社会环境、社会影响
  const society = getSociety(step.day);
  if (society) {
    const socEl = document.createElement('p');
    socEl.className = 'society';
    socEl.textContent = '社会：' + society.background;
    body.appendChild(socEl);
  }

  // 显示历史心理：每一天都有具体的心理、心态、思想
  const psychology = getPsychology(step.day);
  if (psychology) {
    const psyEl = document.createElement('p');
    psyEl.className = 'psychology';
    psyEl.textContent = '心理：' + psychology.psychology;
    body.appendChild(psyEl);
  }

  // 显示历史情绪：每一天都有具体的情绪、感觉、心理
  const emotion = getEmotion(step.day);
  if (emotion) {
    const emoEl = document.createElement('p');
    emoEl.className = 'emotion';
    emoEl.textContent = '情绪：' + emotion.emotion;
    body.appendChild(emoEl);
  }

  // 显示历史氛围：每一天都有具体的氛围、情绪、感觉
  const atmosphere = getAtmosphere(step.day);
  if (atmosphere) {
    const atmEl = document.createElement('p');
    atmEl.className = 'atmosphere';
    atmEl.textContent = '氛围：' + atmosphere.atmosphere;
    body.appendChild(atmEl);
  }

  // 显示历史场景：每一天都有具体的场景、环境、氛围
  const scene = getScene(step.day);
  if (scene) {
    const sceneEl = document.createElement('p');
    sceneEl.className = 'scene';
    sceneEl.textContent = '场景：' + scene.setting;
    body.appendChild(sceneEl);
  }

  // 显示历史对话：每一天都有具体的对话、讨论、交流
  const dialogue = getDialogue(step.day);
  if (dialogue) {
    const dialogueEl = document.createElement('p');
    dialogueEl.className = 'dialogue';
    dialogueEl.textContent = dialogue.speaker + '：「' + dialogue.dialogue + '」';
    body.appendChild(dialogueEl);
  }

  // 显示历史思考：每一天都有具体的思考、反思、启示
  const reflection = getReflection(step.day);
  if (reflection) {
    const refEl = document.createElement('p');
    refEl.className = 'reflection';
    refEl.textContent = reflection.question;
    body.appendChild(refEl);
  }

  // 显示历史启示：每一天都有具体的启示、启发、思考
  const inspiration = getInspiration(step.day);
  if (inspiration) {
    const inspEl = document.createElement('p');
    inspEl.className = 'inspiration';
    inspEl.textContent = '启示：' + inspiration.thought;
    body.appendChild(inspEl);
  }

  // 显示历史教训：每一天都有具体的教训、经验、启示
  const lesson = getLesson(step.day);
  if (lesson) {
    const lessonEl = document.createElement('p');
    lessonEl.className = 'lesson';
    lessonEl.textContent = '教训：' + lesson.experience;
    body.appendChild(lessonEl);
  }

  // 显示历史意义：每一天都有具体的意义、价值、地位
  const significance = getSignificance(step.day);
  if (significance) {
    const sigEl = document.createElement('p');
    sigEl.className = 'significance';
    sigEl.textContent = '意义：' + significance.historical;
    body.appendChild(sigEl);
  }

  // 显示历史影响：每一天都有具体的影响、意义、后果
  const impact = getImpact(step.day);
  if (impact) {
    const impactEl = document.createElement('p');
    impactEl.className = 'impact';
    impactEl.textContent = '影响：' + impact.shortTerm;
    body.appendChild(impactEl);
  }

  // 显示历史对比：红军和敌军的对比
  const comparison = getComparison(step.day);
  if (comparison) {
    const compEl = document.createElement('p');
    compEl.className = 'comparison';
    compEl.textContent = '兵力对比：红军 ' + (comparison.redArmy.troops / 10000).toFixed(1) + '万 vs 敌军 ' + (comparison.enemy.troops / 10000).toFixed(1) + '万（' + comparison.ratio + '）';
    body.appendChild(compEl);
  }

  // 显示历史统计：每一天都有具体的统计、数字、对比
  const stats = getStatistics(step.day);
  if (stats) {
    const statsEl = document.createElement('p');
    statsEl.className = 'statistics';
    statsEl.textContent = '兵力：' + (stats.troops / 10000).toFixed(1) + '万，补给：' + stats.supply + '，士气：' + stats.morale + '，行军：' + stats.distance + ' 公里';
    body.appendChild(statsEl);
  }

  // 显示历史评价：每一天都有具体的评价、影响、意义
  const evaluation = getEvaluation(step.day);
  if (evaluation) {
    const evalEl = document.createElement('p');
    evalEl.className = 'evaluation';
    evalEl.textContent = '评价：' + evaluation.evaluation;
    body.appendChild(evalEl);
  }

  // 显示历史人物：每一天都有具体的人物、角色、故事
  const person = getPerson(step.day);
  if (person) {
    const personEl = document.createElement('p');
    personEl.className = 'person';
    personEl.textContent = person.name + '（' + person.role + '）：' + person.story;
    body.appendChild(personEl);
  }

  // 显示历史文献：每一天都有具体的档案、文献、记录
  const doc = getDocument(step.day);
  if (doc) {
    const docEl = document.createElement('p');
    docEl.className = 'document';
    docEl.textContent = '文献：' + doc.title + '（' + doc.type + '）';
    body.appendChild(docEl);
  }

  // 显示历史引用：每一天都有具体的文献引用、出处、证据
  const citation = getCitation(step.day);
  if (citation) {
    const citeEl = document.createElement('p');
    citeEl.className = 'citation';
    citeEl.textContent = '出处：' + citation.source + '，第 ' + citation.page + ' 页';
    body.appendChild(citeEl);
  }

  // 显示历史细节：每一天都有具体的事件、位置、人物
  const detail = getDailyDetail(step.day);
  if (detail) {
    const detailEl = document.createElement('p');
    detailEl.className = 'daily-detail';
    detailEl.textContent = detail.event;
    body.appendChild(detailEl);

    if (detail.people && detail.people.length > 0) {
      const peopleEl = document.createElement('p');
      peopleEl.className = 'daily-people';
      peopleEl.textContent = '人物：' + detail.people.join('、');
      body.appendChild(peopleEl);
    }
  }
  for (const line of step.scene) {
    const p = document.createElement('p');
    p.textContent = line;
    body.appendChild(p);
  }

  progress.textContent = `${index + 1} / ${SCRIPT.length}`;

  choices.innerHTML = '';
  hint.textContent = step.choices.length === 1 ? '按空格继续' : '选一条路';

  step.choices.forEach((choice, i) => {
    const button = document.createElement('button');
    button.className = 'choice';
    button.type = 'button';
    button.textContent = choice.label;
    button.addEventListener('click', () => choose(i));
    choices.appendChild(button);
  });

  // 视角切换：士兵、指挥官、地图，三种方式讲同一段历史。
  const viewBar = document.getElementById('view-bar');
  viewBar.innerHTML = '';
  for (const [key, view] of Object.entries(PERSPECTIVES)) {
    const text = getViewText(step.day, key);
    if (!text) continue;

    const button = document.createElement('button');
    button.className = 'view-btn';
    button.type = 'button';
    button.textContent = view.label;
    button.title = view.description;
    button.addEventListener('click', () => {
      // 在当前场景文字后面追加这个视角的补充叙述
      const extra = document.createElement('p');
      extra.className = 'view-extra';
      extra.textContent = text;
      body.appendChild(extra);

      // 高亮当前选中的视角
      viewBar.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
      button.classList.add('active');
    });
    viewBar.appendChild(button);
  }

  // 限时节点：启动倒计时，超时自动选最差的那个。
  if (hasTimeLimit(step.day)) {
    startPressure(step.day, () => {
      // 找第一个标记为「不符合历史」的选项，那就是最差的选择。
      const worstIndex = step.choices.findIndex(c => c.correct === false);
      choose(worstIndex >= 0 ? worstIndex : 0);
    });
  } else {
    stopPressure();
  }

  // 让地图跟到这一段的位置。
  onAdvance(step.day, false);

  root.classList.remove('fading');
  void root.offsetWidth;
  root.classList.add('fading');
}

function choose(i) {
  if (phase !== 'scene') return;
  playChoice();
  const step = SCRIPT[index];
  picked = step.choices[i];

  // 选中的按钮高亮，其余置灰，不再给第二次选择。
  const buttons = choices.querySelectorAll('.choice');
  buttons.forEach((button, j) => {
    button.disabled = true;
    if (j === i) {
      button.classList.add('picked');
      // 根据选择是否正确，加不同的反馈
      if (picked.correct === false) {
        button.classList.add('wrong');
      } else if (picked.correct === true) {
        button.classList.add('correct');
      }
    } else {
      button.classList.add('dim');
    }
  });

  // 选完了，停掉倒计时。
  stopPressure();

  // 先结算这个选择的代价，再让队伍走。
  if (picked.cost) {
    applyCost(picked.cost);
  }

  // 先让队伍在地图上真的走一遍。
  phase = 'marching';
  hint.textContent = '行军途中';

  const stepIndex = findMarchIndex(step.day);
  console.log('CHOOSE', step.day, stepIndex, MARCH_LOOKUP.length);
  onJourney(stepIndex, () => reveal());
}

// 把剧本日期对应到 MARCH 数组里的下标。
function findMarchIndex(day) {
  for (let i = MARCH_LOOKUP.length - 1; i >= 0; i--) {
    if (MARCH_LOOKUP[i].day <= day) return i;
  }
  return 0;
}

// 由 main.js 注入，避免这里直接 import history。
let MARCH_LOOKUP = [];
export function setMarchLookup(march) {
  MARCH_LOOKUP = march;
}

function reveal() {
  const step = SCRIPT[index];
  const choice = picked;
  phase = 'result';

  // 行军或渡河的音效：根据地形、河流、战斗强度播放不同的音效
  if (step.path && step.path.length > 1) {
    const isCrossing = step.path.some(p => {
      const [lon, lat] = p;
      return lon > 105.7 && lon < 105.9 && lat > 28.2 && lat < 28.5;
    });

    if (isCrossing) {
      // 赤水河
      playWaterRiver('chishui');
    } else {
      // 根据地形播放不同的脚步声
      const terrain = step.place && step.place.includes('山') ? 'mountain' : 'plain';
      playMarchTerrain(terrain);
    }
  }

  // 战斗场景的枪声
  if (step.title && (step.title.includes('战斗') || step.title.includes('大捷'))) {
    playBattle('high');
  }

  body.innerHTML = '';

  // 显示历史背景：每一天都有具体的背景、影响、意义
  const background = getHistoricalBackground(step.day);
  if (background) {
    const bgEl = document.createElement('p');
    bgEl.className = 'historical-background';
    bgEl.textContent = background.background;
    body.appendChild(bgEl);

    const impactEl = document.createElement('p');
    impactEl.className = 'historical-impact';
    impactEl.textContent = '影响：' + background.impact;
    body.appendChild(impactEl);

    const sigEl = document.createElement('p');
    sigEl.className = 'historical-significance';
    sigEl.textContent = '意义：' + background.significance;
    body.appendChild(sigEl);
  }

  // 显示历史戏剧：每一天都有具体的戏剧背景、戏剧环境、戏剧影响
  const drama = getDrama(step.day);
  if (drama) {
    const dramaEl = document.createElement('p');
    dramaEl.className = 'drama';
    dramaEl.textContent = '戏剧：' + drama.background;
    body.appendChild(dramaEl);
  }

  // 显示历史舞蹈：每一天都有具体的舞蹈背景、舞蹈环境、舞蹈影响
  const dance = getDance(step.day);
  if (dance) {
    const danceEl = document.createElement('p');
    danceEl.className = 'dance';
    danceEl.textContent = '舞蹈：' + dance.background;
    body.appendChild(danceEl);
  }

  // 显示历史音乐：每一天都有具体的音乐背景、音乐环境、音乐影响
  const music = getMusic(step.day);
  if (music) {
    const musicEl = document.createElement('p');
    musicEl.className = 'music';
    musicEl.textContent = '音乐：' + music.background;
    body.appendChild(musicEl);
  }

  // 显示历史文学：每一天都有具体的文学背景、文学环境、文学影响
  const literature = getLiterature(step.day);
  if (literature) {
    const litEl = document.createElement('p');
    litEl.className = 'literature';
    litEl.textContent = '文学：' + literature.background;
    body.appendChild(litEl);
  }

  // 显示历史艺术：每一天都有具体的艺术背景、艺术环境、艺术影响
  const art = getArt(step.day);
  if (art) {
    const artEl = document.createElement('p');
    artEl.className = 'art';
    artEl.textContent = '艺术：' + art.background;
    body.appendChild(artEl);
  }

  // 显示历史媒体：每一天都有具体的媒体背景、媒体环境、媒体影响
  const media = getMedia(step.day);
  if (media) {
    const mediaEl = document.createElement('p');
    mediaEl.className = 'media';
    mediaEl.textContent = '媒体：' + media.background;
    body.appendChild(mediaEl);
  }

  // 显示历史通信：每一天都有具体的通信背景、通信环境、通信影响
  const communication = getCommunication(step.day);
  if (communication) {
    const commEl = document.createElement('p');
    commEl.className = 'communication';
    commEl.textContent = '通信：' + communication.background;
    body.appendChild(commEl);
  }

  // 显示历史交通：每一天都有具体的交通背景、交通环境、交通影响
  const transport = getTransport(step.day);
  if (transport) {
    const transEl = document.createElement('p');
    transEl.className = 'transport';
    transEl.textContent = '交通：' + transport.background;
    body.appendChild(transEl);
  }

  // 显示历史医疗：每一天都有具体的医疗背景、医疗环境、医疗影响
  const medical = getMedical(step.day);
  if (medical) {
    const medEl = document.createElement('p');
    medEl.className = 'medical';
    medEl.textContent = '医疗：' + medical.background;
    body.appendChild(medEl);
  }

  // 显示历史教育：每一天都有具体的教育背景、教育环境、教育影响
  const education = getEducation(step.day);
  if (education) {
    const eduEl = document.createElement('p');
    eduEl.className = 'education';
    eduEl.textContent = '教育：' + education.background;
    body.appendChild(eduEl);
  }

  // 显示历史语言：每一天都有具体的语言背景、语言环境、语言影响
  const language = getLanguage(step.day);
  if (language) {
    const langEl = document.createElement('p');
    langEl.className = 'language';
    langEl.textContent = '语言：' + language.background;
    body.appendChild(langEl);
  }

  // 显示历史宗教：每一天都有具体的宗教背景、宗教环境、宗教影响
  const religion = getReligion(step.day);
  if (religion) {
    const relEl = document.createElement('p');
    relEl.className = 'religion';
    relEl.textContent = '宗教：' + religion.background;
    body.appendChild(relEl);
  }

  // 显示历史民族：每一天都有具体的民族背景、民族环境、民族影响
  const ethnic = getEthnic(step.day);
  if (ethnic) {
    const ethEl = document.createElement('p');
    ethEl.className = 'ethnic';
    ethEl.textContent = '民族：' + ethnic.background;
    body.appendChild(ethEl);
  }

  // 显示历史人口：每一天都有具体的人口背景、人口环境、人口影响
  const population = getPopulation(step.day);
  if (population) {
    const popEl = document.createElement('p');
    popEl.className = 'population';
    popEl.textContent = '人口：' + population.background;
    body.appendChild(popEl);
  }

  // 显示历史村庄：每一天都有具体的村庄背景、村庄环境、村庄影响
  const villages = getVillages(step.day);
  if (villages) {
    const villageEl = document.createElement('p');
    villageEl.className = 'villages';
    villageEl.textContent = '村庄：' + villages.background;
    body.appendChild(villageEl);
  }

  // 显示历史桥梁：每一天都有具体的桥梁背景、桥梁环境、桥梁影响
  const bridges = getBridges(step.day);
  if (bridges) {
    const bridgeEl = document.createElement('p');
    bridgeEl.className = 'bridges';
    bridgeEl.textContent = '桥梁：' + bridges.background;
    body.appendChild(bridgeEl);
  }

  // 显示历史道路：每一天都有具体的道路背景、道路环境、道路影响
  const roads = getRoads(step.day);
  if (roads) {
    const roadEl = document.createElement('p');
    roadEl.className = 'roads';
    roadEl.textContent = '道路：' + roads.background;
    body.appendChild(roadEl);
  }

  // 显示历史河流：每一天都有具体的河流背景、河流环境、河流影响
  const rivers = getRivers(step.day);
  if (rivers) {
    const rivEl = document.createElement('p');
    rivEl.className = 'rivers';
    rivEl.textContent = '河流：' + rivers.background;
    body.appendChild(rivEl);
  }

  // 显示历史地形：每一天都有具体的地形背景、地形环境、地形影响
  const terrain = getTerrain(step.day);
  if (terrain) {
    const terEl = document.createElement('p');
    terEl.className = 'terrain';
    terEl.textContent = '地形：' + terrain.background;
    body.appendChild(terEl);
  }

  // 显示历史气候：每一天都有具体的气候背景、气候环境、气候影响
  const climate = getClimate(step.day);
  if (climate) {
    const cliEl = document.createElement('p');
    cliEl.className = 'climate';
    cliEl.textContent = '气候：' + climate.background;
    body.appendChild(cliEl);
  }

  // 显示历史地理：每一天都有具体的地理背景、地理环境、地理影响
  const geography = getGeography(step.day);
  if (geography) {
    const geoEl = document.createElement('p');
    geoEl.className = 'geography';
    geoEl.textContent = '地理：' + geography.background;
    body.appendChild(geoEl);
  }

  // 显示历史军事：每一天都有具体的军事背景、军事环境、军事影响
  const military = getMilitary(step.day);
  if (military) {
    const milEl = document.createElement('p');
    milEl.className = 'military';
    milEl.textContent = '军事：' + military.background;
    body.appendChild(milEl);
  }

  // 显示历史文化：每一天都有具体的文化背景、文化环境、文化影响
  const culture = getCulture(step.day);
  if (culture) {
    const culEl = document.createElement('p');
    culEl.className = 'culture';
    culEl.textContent = '文化：' + culture.background;
    body.appendChild(culEl);
  }

  // 显示历史经济：每一天都有具体的经济背景、经济环境、经济影响
  const economy = getEconomy(step.day);
  if (economy) {
    const ecoEl = document.createElement('p');
    ecoEl.className = 'economy';
    ecoEl.textContent = '经济：' + economy.background;
    body.appendChild(ecoEl);
  }

  // 显示历史政治：每一天都有具体的政治背景、政治环境、政治影响
  const politics = getPolitics(step.day);
  if (politics) {
    const polEl = document.createElement('p');
    polEl.className = 'politics';
    polEl.textContent = '政治：' + politics.background;
    body.appendChild(polEl);
  }

  // 显示历史社会：每一天都有具体的社会背景、社会环境、社会影响
  const society = getSociety(step.day);
  if (society) {
    const socEl = document.createElement('p');
    socEl.className = 'society';
    socEl.textContent = '社会：' + society.background;
    body.appendChild(socEl);
  }

  // 显示历史心理：每一天都有具体的心理、心态、思想
  const psychology = getPsychology(step.day);
  if (psychology) {
    const psyEl = document.createElement('p');
    psyEl.className = 'psychology';
    psyEl.textContent = '心理：' + psychology.psychology;
    body.appendChild(psyEl);
  }

  // 显示历史情绪：每一天都有具体的情绪、感觉、心理
  const emotion = getEmotion(step.day);
  if (emotion) {
    const emoEl = document.createElement('p');
    emoEl.className = 'emotion';
    emoEl.textContent = '情绪：' + emotion.emotion;
    body.appendChild(emoEl);
  }

  // 显示历史氛围：每一天都有具体的氛围、情绪、感觉
  const atmosphere = getAtmosphere(step.day);
  if (atmosphere) {
    const atmEl = document.createElement('p');
    atmEl.className = 'atmosphere';
    atmEl.textContent = '氛围：' + atmosphere.atmosphere;
    body.appendChild(atmEl);
  }

  // 显示历史场景：每一天都有具体的场景、环境、氛围
  const scene = getScene(step.day);
  if (scene) {
    const sceneEl = document.createElement('p');
    sceneEl.className = 'scene';
    sceneEl.textContent = '场景：' + scene.setting;
    body.appendChild(sceneEl);
  }

  // 显示历史对话：每一天都有具体的对话、讨论、交流
  const dialogue = getDialogue(step.day);
  if (dialogue) {
    const dialogueEl = document.createElement('p');
    dialogueEl.className = 'dialogue';
    dialogueEl.textContent = dialogue.speaker + '：「' + dialogue.dialogue + '」';
    body.appendChild(dialogueEl);
  }

  // 显示历史思考：每一天都有具体的思考、反思、启示
  const reflection = getReflection(step.day);
  if (reflection) {
    const refEl = document.createElement('p');
    refEl.className = 'reflection';
    refEl.textContent = reflection.question;
    body.appendChild(refEl);
  }

  // 显示历史启示：每一天都有具体的启示、启发、思考
  const inspiration = getInspiration(step.day);
  if (inspiration) {
    const inspEl = document.createElement('p');
    inspEl.className = 'inspiration';
    inspEl.textContent = '启示：' + inspiration.thought;
    body.appendChild(inspEl);
  }

  // 显示历史教训：每一天都有具体的教训、经验、启示
  const lesson = getLesson(step.day);
  if (lesson) {
    const lessonEl = document.createElement('p');
    lessonEl.className = 'lesson';
    lessonEl.textContent = '教训：' + lesson.experience;
    body.appendChild(lessonEl);
  }

  // 显示历史意义：每一天都有具体的意义、价值、地位
  const significance = getSignificance(step.day);
  if (significance) {
    const sigEl = document.createElement('p');
    sigEl.className = 'significance';
    sigEl.textContent = '意义：' + significance.historical;
    body.appendChild(sigEl);
  }

  // 显示历史影响：每一天都有具体的影响、意义、后果
  const impact = getImpact(step.day);
  if (impact) {
    const impactEl = document.createElement('p');
    impactEl.className = 'impact';
    impactEl.textContent = '影响：' + impact.shortTerm;
    body.appendChild(impactEl);
  }

  // 显示历史对比：红军和敌军的对比
  const comparison = getComparison(step.day);
  if (comparison) {
    const compEl = document.createElement('p');
    compEl.className = 'comparison';
    compEl.textContent = '兵力对比：红军 ' + (comparison.redArmy.troops / 10000).toFixed(1) + '万 vs 敌军 ' + (comparison.enemy.troops / 10000).toFixed(1) + '万（' + comparison.ratio + '）';
    body.appendChild(compEl);
  }

  // 显示历史统计：每一天都有具体的统计、数字、对比
  const stats = getStatistics(step.day);
  if (stats) {
    const statsEl = document.createElement('p');
    statsEl.className = 'statistics';
    statsEl.textContent = '兵力：' + (stats.troops / 10000).toFixed(1) + '万，补给：' + stats.supply + '，士气：' + stats.morale + '，行军：' + stats.distance + ' 公里';
    body.appendChild(statsEl);
  }

  // 显示历史评价：每一天都有具体的评价、影响、意义
  const evaluation = getEvaluation(step.day);
  if (evaluation) {
    const evalEl = document.createElement('p');
    evalEl.className = 'evaluation';
    evalEl.textContent = '评价：' + evaluation.evaluation;
    body.appendChild(evalEl);
  }

  // 显示历史人物：每一天都有具体的人物、角色、故事
  const person = getPerson(step.day);
  if (person) {
    const personEl = document.createElement('p');
    personEl.className = 'person';
    personEl.textContent = person.name + '（' + person.role + '）：' + person.story;
    body.appendChild(personEl);
  }

  // 显示历史文献：每一天都有具体的档案、文献、记录
  const doc = getDocument(step.day);
  if (doc) {
    const docEl = document.createElement('p');
    docEl.className = 'document';
    docEl.textContent = '文献：' + doc.title + '（' + doc.type + '）';
    body.appendChild(docEl);
  }

  // 显示历史引用：每一天都有具体的文献引用、出处、证据
  const citation = getCitation(step.day);
  if (citation) {
    const citeEl = document.createElement('p');
    citeEl.className = 'citation';
    citeEl.textContent = '出处：' + citation.source + '，第 ' + citation.page + ' 页';
    body.appendChild(citeEl);
  }

  // 显示历史细节：每一天都有具体的事件、位置、人物
  const detail = getDailyDetail(step.day);
  if (detail) {
    const detailEl = document.createElement('p');
    detailEl.className = 'daily-detail';
    detailEl.textContent = detail.event;
    body.appendChild(detailEl);

    if (detail.people && detail.people.length > 0) {
      const peopleEl = document.createElement('p');
      peopleEl.className = 'daily-people';
      peopleEl.textContent = '人物：' + detail.people.join('、');
      body.appendChild(peopleEl);
    }
  }

  // 选错了的话，先走一段支线剧情。
  // 这让选择真正有重量：你的判断会影响接下来发生什么。
  const branch = getBranch(step.day);
  if (choice.correct === false && branch) {
    // 先显示支线标题
    const branchTitle = document.createElement('p');
    branchTitle.className = 'branch-title';
    branchTitle.textContent = '—— ' + branch.title + ' ——';
    body.appendChild(branchTitle);

    // 显示支线剧情
    for (const line of branch.scene) {
      const p = document.createElement('p');
      p.textContent = line;
      body.appendChild(p);
    }

    // 支线的代价
    if (branch.cost) {
      applyCost(branch.cost);
    }

    const divider = document.createElement('p');
    divider.className = 'divider';
    divider.textContent = '—— 真实历史上 ——';
    body.appendChild(divider);
  } else if (choice.correct === false && choice.alternative) {
    // 没有支线的话，退回到 alternative 文本
    const alt = document.createElement('p');
    alt.className = 'alternative';
    alt.textContent = choice.alternative;
    body.appendChild(alt);

    const divider = document.createElement('p');
    divider.className = 'divider';
    divider.textContent = '—— 真实历史上 ——';
    body.appendChild(divider);
  }

  for (const line of choice.result) {
    const p = document.createElement('p');
    p.textContent = line;
    body.appendChild(p);
  }

  hint.textContent = '按空格继续';

  const nextButton = document.createElement('button');
  nextButton.className = 'choice next';
  nextButton.type = 'button';
  nextButton.textContent = index === SCRIPT.length - 1 ? '合上地图' : '继续';
  nextButton.addEventListener('click', next);
  choices.appendChild(nextButton);

  // 揭晓的时候把相机推到这一段的关键位置。
  onAdvance(step.day, true);
}

function next() {
  if (index >= SCRIPT.length - 1) {
    finish();
    return;
  }
  index += 1;
  show();
}

function finish() {
  showEnding();
}

// 结局之后重新开始。
export function restart() {
  index = 0;
  show();
}
