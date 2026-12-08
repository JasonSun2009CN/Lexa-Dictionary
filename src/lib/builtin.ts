export interface BuiltinSense {
  pos: string;
  zh: string;
  en?: string;
  example?: { en: string; zh: string };
}

export interface BuiltinEntry {
  word: string;
  phonetic?: string;
  senses: BuiltinSense[];
  forms?: string;
  note?: string;
}

const entries: BuiltinEntry[] = [
  {
    word: "dictionary",
    phonetic: "/ˈdɪkʃənri/",
    forms: "复数 dictionaries",
    senses: [
      {
        pos: "n.",
        zh: "词典，字典",
        en: "a book or electronic resource that lists the words of a language and gives their meaning",
        example: {
          en: "Look it up in the dictionary if you are not sure.",
          zh: "如果不确定，就查一下词典。",
        },
      },
      {
        pos: "n.",
        zh: "（计算机）字典，键值表",
      },
    ],
  },
  {
    word: "ephemeral",
    phonetic: "/ɪˈfemərəl/",
    senses: [
      {
        pos: "adj.",
        zh: "短暂的，转瞬即逝的",
        en: "lasting for a very short time",
        example: {
          en: "Fame in the internet age can be remarkably ephemeral.",
          zh: "互联网时代的名气往往转瞬即逝。",
        },
      },
    ],
  },
  {
    word: "serendipity",
    phonetic: "/ˌserənˈdɪpəti/",
    senses: [
      {
        pos: "n.",
        zh: "意外的幸运发现；机缘巧合",
        en: "the occurrence of events by chance in a happy or beneficial way",
        example: {
          en: "The discovery was a happy piece of serendipity.",
          zh: "这个发现纯属机缘巧合。",
        },
      },
    ],
  },
  {
    word: "ubiquitous",
    phonetic: "/juːˈbɪkwɪtəs/",
    senses: [
      {
        pos: "adj.",
        zh: "无处不在的，普遍存在的",
        en: "present, appearing, or found everywhere",
        example: {
          en: "Smartphones have become ubiquitous in daily life.",
          zh: "智能手机在日常生活中已经无处不在。",
        },
      },
    ],
  },
  {
    word: "resilience",
    phonetic: "/rɪˈzɪliəns/",
    senses: [
      {
        pos: "n.",
        zh: "韧性；恢复力；适应力",
        en: "the capacity to recover quickly from difficulties",
        example: {
          en: "The community showed great resilience after the storm.",
          zh: "风暴过后，社区展现出了强大的恢复力。",
        },
      },
    ],
  },
  {
    word: "nuance",
    phonetic: "/ˈnjuːɑːns/",
    senses: [
      {
        pos: "n.",
        zh: "细微差别；微妙之处",
        en: "a subtle difference in meaning, expression, or sound",
        example: {
          en: "She understands the nuances of the language.",
          zh: "她理解这门语言的细微之处。",
        },
      },
    ],
  },
  {
    word: "lucid",
    phonetic: "/ˈluːsɪd/",
    senses: [
      {
        pos: "adj.",
        zh: "清晰的，明白易懂的",
        en: "expressed clearly; easy to understand",
      },
      {
        pos: "adj.",
        zh: "头脑清醒的",
        example: {
          en: "He remained lucid until the very end.",
          zh: "直到最后他头脑都很清醒。",
        },
      },
    ],
  },
  {
    word: "eloquent",
    phonetic: "/ˈeləkwənt/",
    senses: [
      {
        pos: "adj.",
        zh: "雄辩的，有说服力的",
        en: "fluent or persuasive in speaking or writing",
        example: {
          en: "She gave an eloquent speech in defense of the project.",
          zh: "她为这个项目发表了一场雄辩的演讲。",
        },
      },
    ],
  },
  {
    word: "ambiguous",
    phonetic: "/æmˈbɪɡjuəs/",
    senses: [
      {
        pos: "adj.",
        zh: "模棱两可的，含糊不清的",
        en: "open to more than one interpretation",
        example: {
          en: "His reply was deliberately ambiguous.",
          zh: "他的回答故意含糊其辞。",
        },
      },
    ],
  },
  {
    word: "meticulous",
    phonetic: "/məˈtɪkjələs/",
    senses: [
      {
        pos: "adj.",
        zh: "一丝不苟的，极其仔细的",
        en: "showing great attention to detail; very careful and precise",
        example: {
          en: "She keeps meticulous records of every experiment.",
          zh: "她一丝不苟地记录每一次实验。",
        },
      },
    ],
  },
  {
    word: "profound",
    phonetic: "/prəˈfaʊnd/",
    senses: [
      {
        pos: "adj.",
        zh: "深刻的，深远的",
        en: "very great or intense; having deep insight",
        example: {
          en: "The book had a profound influence on my thinking.",
          zh: "这本书对我的思想产生了深远的影响。",
        },
      },
    ],
  },
  {
    word: "pragmatic",
    phonetic: "/præɡˈmætɪk/",
    senses: [
      {
        pos: "adj.",
        zh: "务实的，讲求实际的",
        en: "dealing with things sensibly and realistically",
        example: {
          en: "We need a pragmatic approach to the problem.",
          zh: "我们需要一种务实的方法来解决这个问题。",
        },
      },
    ],
  },
  {
    word: "tranquil",
    phonetic: "/ˈtræŋkwɪl/",
    senses: [
      {
        pos: "adj.",
        zh: "宁静的，安详的",
        en: "free from disturbance; calm",
        example: {
          en: "The lake was tranquil in the early morning.",
          zh: "清晨的湖面十分宁静。",
        },
      },
    ],
  },
  {
    word: "vibrant",
    phonetic: "/ˈvaɪbrənt/",
    senses: [
      {
        pos: "adj.",
        zh: "充满活力的；鲜艳的",
        en: "full of energy and enthusiasm; bright and striking",
        example: {
          en: "The city has a vibrant art scene.",
          zh: "这座城市有着充满活力的艺术氛围。",
        },
      },
    ],
  },
  {
    word: "candid",
    phonetic: "/ˈkændɪd/",
    senses: [
      {
        pos: "adj.",
        zh: "坦率的，直言不讳的",
        en: "truthful and straightforward; frank",
        example: {
          en: "Thank you for your candid feedback.",
          zh: "谢谢你坦率的反馈。",
        },
      },
    ],
  },
  {
    word: "diligent",
    phonetic: "/ˈdɪlɪdʒənt/",
    senses: [
      {
        pos: "adj.",
        zh: "勤奋的，用功的",
        en: "showing care and effort in your work",
        example: {
          en: "He is a diligent student who never gives up.",
          zh: "他是个从不放弃的勤奋学生。",
        },
      },
    ],
  },
  {
    word: "empathy",
    phonetic: "/ˈempəθi/",
    senses: [
      {
        pos: "n.",
        zh: "同理心，共情",
        en: "the ability to understand and share the feelings of another",
        example: {
          en: "A good doctor listens with empathy.",
          zh: "好医生会带着同理心去倾听。",
        },
      },
    ],
  },
  {
    word: "nostalgia",
    phonetic: "/nɒˈstældʒə/",
    senses: [
      {
        pos: "n.",
        zh: "怀旧，乡愁",
        en: "a sentimental longing for the past",
        example: {
          en: "The old song filled her with nostalgia.",
          zh: "那首老歌让她满是怀旧之情。",
        },
      },
    ],
  },
  {
    word: "solitude",
    phonetic: "/ˈsɒlɪtjuːd/",
    senses: [
      {
        pos: "n.",
        zh: "独处，孤独",
        en: "the state of being alone, especially when peaceful",
        example: {
          en: "He enjoys the solitude of early mornings.",
          zh: "他享受清晨独处的时光。",
        },
      },
    ],
  },
  {
    word: "curiosity",
    phonetic: "/ˌkjʊəriˈɒsəti/",
    senses: [
      {
        pos: "n.",
        zh: "好奇心；奇物",
        en: "a strong desire to know or learn something",
        example: {
          en: "Curiosity is the beginning of wisdom.",
          zh: "好奇心是智慧的开端。",
        },
      },
    ],
  },
  {
    word: "gratitude",
    phonetic: "/ˈɡrætɪtjuːd/",
    senses: [
      {
        pos: "n.",
        zh: "感激，感谢",
        en: "the quality of being thankful",
        example: {
          en: "She expressed her gratitude with a handwritten note.",
          zh: "她用一封手写短笺表达了感谢。",
        },
      },
    ],
  },
  {
    word: "integrity",
    phonetic: "/ɪnˈteɡrəti/",
    senses: [
      {
        pos: "n.",
        zh: "正直，诚实",
        en: "the quality of being honest and having strong moral principles",
      },
      {
        pos: "n.",
        zh: "完整，完好",
      },
    ],
  },
  {
    word: "versatile",
    phonetic: "/ˈvɜːsətaɪl/",
    senses: [
      {
        pos: "adj.",
        zh: "多才多艺的；用途广泛的",
        en: "able to adapt or be adapted to many different functions",
        example: {
          en: "Eggs are one of the most versatile ingredients.",
          zh: "鸡蛋是用途最广泛的食材之一。",
        },
      },
    ],
  },
  {
    word: "tenacious",
    phonetic: "/təˈneɪʃəs/",
    senses: [
      {
        pos: "adj.",
        zh: "坚韧不拔的；紧握不放的",
        en: "holding firmly to something; persistent",
        example: {
          en: "Her tenacious spirit carried her through hard times.",
          zh: "她坚韧不拔的精神帮她度过了艰难时期。",
        },
      },
    ],
  },
  {
    word: "illuminate",
    phonetic: "/ɪˈluːmɪneɪt/",
    senses: [
      {
        pos: "v.",
        zh: "照亮；阐明",
        en: "to light up; to help explain something",
        example: {
          en: "The research illuminates how memory works.",
          zh: "这项研究阐明了记忆是如何运作的。",
        },
      },
    ],
  },
  {
    word: "paradox",
    phonetic: "/ˈpærədɒks/",
    senses: [
      {
        pos: "n.",
        zh: "悖论；自相矛盾的事物",
        en: "a seemingly absurd statement that may prove to be true",
        example: {
          en: "It is a paradox that the more we have, the less we appreciate.",
          zh: "我们拥有的越多，越不懂珍惜，这是一个悖论。",
        },
      },
    ],
  },
  {
    word: "coherent",
    phonetic: "/kəʊˈhɪərənt/",
    senses: [
      {
        pos: "adj.",
        zh: "连贯的，条理清楚的",
        en: "logical and consistent",
        example: {
          en: "She presented a coherent argument.",
          zh: "她提出了一个条理清晰的论点。",
        },
      },
    ],
  },
  {
    word: "aesthetic",
    phonetic: "/iːsˈθetɪk/",
    senses: [
      {
        pos: "adj.",
        zh: "审美的，美学的",
        example: {
          en: "The building has enormous aesthetic appeal.",
          zh: "这座建筑有极强的审美吸引力。",
        },
      },
      {
        pos: "n.",
        zh: "审美观，美学",
      },
    ],
  },
  {
    word: "contemplate",
    phonetic: "/ˈkɒntəmpleɪt/",
    senses: [
      {
        pos: "v.",
        zh: "沉思，仔细考虑",
        en: "to think about something deeply",
        example: {
          en: "He sat by the window, contemplating his next move.",
          zh: "他坐在窗边，思考着下一步。",
        },
      },
    ],
  },
  {
    word: "inevitable",
    phonetic: "/ɪnˈevɪtəbl/",
    senses: [
      {
        pos: "adj.",
        zh: "不可避免的，必然发生的",
        en: "certain to happen; unavoidable",
        example: {
          en: "Change is inevitable; growth is optional.",
          zh: "变化不可避免，成长却是选择。",
        },
      },
    ],
  },
  {
    word: "formidable",
    phonetic: "/ˈfɔːmɪdəbl/",
    senses: [
      {
        pos: "adj.",
        zh: "令人敬畏的；艰巨的",
        en: "inspiring fear or respect through being impressively large or capable",
        example: {
          en: "They faced a formidable opponent.",
          zh: "他们面对着一个强大的对手。",
        },
      },
    ],
  },
  {
    word: "obsolete",
    phonetic: "/ˈɒbsəliːt/",
    senses: [
      {
        pos: "adj.",
        zh: "过时的，废弃的",
        en: "no longer produced or used; out of date",
        example: {
          en: "The technology became obsolete within five years.",
          zh: "这项技术在五年内就过时了。",
        },
      },
    ],
  },
  {
    word: "pristine",
    phonetic: "/ˈprɪstiːn/",
    senses: [
      {
        pos: "adj.",
        zh: "崭新的，未受污染的",
        en: "in its original condition; spotless",
        example: {
          en: "The beach was pristine and empty.",
          zh: "那片海滩洁净而空旷。",
        },
      },
    ],
  },
  {
    word: "reluctant",
    phonetic: "/rɪˈlʌktənt/",
    senses: [
      {
        pos: "adj.",
        zh: "不情愿的，勉强的",
        en: "unwilling and hesitant",
        example: {
          en: "She was reluctant to leave her hometown.",
          zh: "她不愿离开家乡。",
        },
      },
    ],
  },
  {
    word: "spontaneous",
    phonetic: "/spɒnˈteɪniəs/",
    senses: [
      {
        pos: "adj.",
        zh: "自发的，即兴的",
        en: "done without planning; arising naturally",
        example: {
          en: "The audience broke into spontaneous applause.",
          zh: "观众自发地鼓起掌来。",
        },
      },
    ],
  },
  {
    word: "subtle",
    phonetic: "/ˈsʌtl/",
    senses: [
      {
        pos: "adj.",
        zh: "微妙的，不易察觉的；精巧的",
        en: "so delicate or precise as to be difficult to describe",
        example: {
          en: "There is a subtle difference between the two words.",
          zh: "这两个词之间有微妙的差别。",
        },
      },
    ],
  },
  {
    word: "wander",
    phonetic: "/ˈwɒndə/",
    senses: [
      {
        pos: "v.",
        zh: "漫步，闲逛；走神",
        en: "to walk slowly around without a definite purpose",
        example: {
          en: "We wandered through the old town for hours.",
          zh: "我们在老城里闲逛了几个小时。",
        },
      },
    ],
  },
  {
    word: "zenith",
    phonetic: "/ˈzenɪθ/",
    senses: [
      {
        pos: "n.",
        zh: "顶点，巅峰；天顶",
        en: "the highest point or state",
        example: {
          en: "The empire reached its zenith in the 16th century.",
          zh: "这个帝国在16世纪达到鼎盛。",
        },
      },
    ],
  },
  {
    word: "hello",
    phonetic: "/həˈləʊ/",
    senses: [
      {
        pos: "int.",
        zh: "你好；喂",
        en: "used as a greeting",
        example: {
          en: "Hello, is anyone there?",
          zh: "喂，有人在吗？",
        },
      },
    ],
  },
  {
    word: "beautiful",
    phonetic: "/ˈbjuːtɪfl/",
    senses: [
      {
        pos: "adj.",
        zh: "美丽的，漂亮的",
        en: "pleasing the senses or mind aesthetically",
        example: {
          en: "What a beautiful morning!",
          zh: "多么美好的早晨！",
        },
      },
    ],
  },
  {
    word: "learn",
    phonetic: "/lɜːn/",
    forms: "过去式 learned/learnt",
    senses: [
      {
        pos: "v.",
        zh: "学习，学会；得知",
        en: "to gain knowledge or skill by study or experience",
        example: {
          en: "The best way to learn a word is to use it.",
          zh: "学一个单词最好的方法就是使用它。",
        },
      },
    ],
  },
];

export const builtinDictionary = {
  id: "builtin",
  name: "Lexa 基础词典",
  description: "内置的精选英汉词条，用于开箱即查。导入自己的 mdx 词库可获得完整释义。",
  entries,
};

export function renderBuiltinHTML(entry: BuiltinEntry): string {
  const senses = entry.senses
    .map(
      (s, i) => `
      <div class="sense">
        <span class="sense-index">${i + 1}</span>
        <span class="pos">${s.pos}</span>
        <span class="def">${escapeHTML(s.zh)}</span>
        ${s.en ? `<div class="def-en">${escapeHTML(s.en)}</div>` : ""}
        ${
          s.example
            ? `<div class="example"><span class="ex-en">${escapeHTML(s.example.en)}</span><span class="ex-zh">${escapeHTML(
                s.example.zh,
              )}</span></div>`
            : ""
        }
      </div>`,
    )
    .join("");
  return `
    <div class="lexa-builtin-entry">
      <div class="entry-head">
        <h1 class="headword">${escapeHTML(entry.word)}</h1>
        ${entry.phonetic ? `<span class="phonetic">${escapeHTML(entry.phonetic)}</span>` : ""}
      </div>
      ${entry.forms ? `<div class="forms">${escapeHTML(entry.forms)}</div>` : ""}
      <div class="senses">${senses}</div>
      ${entry.note ? `<div class="note">${escapeHTML(entry.note)}</div>` : ""}
    </div>`;
}

function escapeHTML(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
