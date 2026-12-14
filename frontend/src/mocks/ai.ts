import type { AnalysisResult, Finding } from '@/types';

import type { RequirementRecord, ScenarioRecord } from './db';
import { event } from './log';

// Canned stand-ins for what n8n and the LLM return. The mock never reads the uploaded file.
type Draft = {
  section: string;
  title: string;
  text: string;
  findings?: Omit<Finding, 'n' | 'resolved' | 'related'>[];
  rewrite?: string;
};

const fromFiles: Draft[] = [
  {
    section: 'Accounts',
    title: 'Update the delivery address',
    text: 'Users shall be able to update their delivery address.',
    findings: [
      {
        kind: 'missing-information',
        text: 'It doesn’t say whether the address can change after an order is placed.',
        phrase: 'update their delivery address',
      },
    ],
  },
  {
    section: 'Accounts',
    title: 'Send a password reset link valid for 1 hour',
    text: 'The system shall send a password reset link that stays valid for 1 hour.',
  },
  {
    section: 'Checkout',
    title: 'Load the checkout page quickly',
    text: 'The checkout page shall load quickly.',
    findings: [
      {
        kind: 'ambiguous',
        text: '“Quickly” has no measure. Say how fast it must load.',
        phrase: 'quickly',
      },
    ],
    rewrite: 'The checkout page shall load within 2 seconds.',
  },
  {
    section: 'Orders',
    title: 'Keep order records for 5 years',
    text: 'The system shall keep order records for 5 years.',
  },
  {
    section: 'Orders',
    title: 'Cancel an order before it ships',
    text: 'Users shall be able to cancel an order before it ships.',
  },
  {
    section: 'Security',
    title: 'Sign out inactive sessions',
    text: 'The system shall sign out inactive sessions after a while.',
    findings: [
      {
        kind: 'ambiguous',
        text: '“After a while” has no measure. Say how many minutes.',
        phrase: 'after a while',
      },
    ],
    rewrite: 'The system shall sign out sessions after 30 minutes without activity.',
  },
  {
    section: 'Catalog',
    title: 'Mark out-of-stock products as unavailable',
    text: 'The system shall show products that are out of stock as unavailable.',
  },
  {
    section: 'Checkout',
    title: 'Save several delivery addresses',
    text: 'Users shall be able to save several delivery addresses.',
    findings: [
      {
        kind: 'ambiguous',
        text: '“Several” has no number. Say how many addresses.',
        phrase: 'several',
      },
    ],
  },
  {
    section: 'Notifications',
    title: 'Text the customer when an order ships',
    text: 'The system shall notify users by SMS when an order ships.',
  },
];

const vague: [word: RegExp, label: string, replacement: string | null][] = [
  [/\bquickly\b/i, 'Quickly', 'within 1 second'],
  [/\bfast\b/i, 'Fast', 'within 2 seconds'],
  [/\bseveral\b/i, 'Several', null],
  [/\beasy to use\b/i, 'Easy to use', null],
  [/\buser-friendly\b/i, 'User-friendly', null],
  [/\bafter a while\b/i, 'After a while', 'after 30 minutes'],
];

function titleOf(text: string) {
  const bare = text
    .replace(/\.$/, '')
    .replace(/^(the system|users) shall (be able to )?/i, '')
    .replace(/^the /i, '')
    .trim();
  const title = bare.charAt(0).toUpperCase() + bare.slice(1);
  return title.length > 80 ? `${title.slice(0, 77)}…` : title;
}

function typedDraft(line: string): Draft {
  const text = /[.!?]$/.test(line) ? line : `${line}.`;
  const hit = vague.find(([word]) => word.test(text));
  if (!hit) return { section: 'Typed requirements', title: titleOf(text), text };
  const [word, label, replacement] = hit;
  return {
    section: 'Typed requirements',
    title: titleOf(text),
    text,
    findings: [
      {
        kind: 'ambiguous',
        text: `“${label}” has no measure. Say exactly how much.`,
        phrase: text.match(word)?.[0] ?? null,
      },
    ],
    ...(replacement && { rewrite: text.replace(word, replacement) }),
  };
}

export function recheck(requirement: RequirementRecord) {
  const draft = typedDraft(requirement.text);
  if (!draft.findings) return { findings: requirement.findings, rewrite: requirement.rewrite };
  return {
    findings: draft.findings.map((finding, index) => ({
      ...finding,
      n: index + 1,
      related: null,
      resolved: false,
    })),
    rewrite: draft.rewrite ?? null,
  };
}

export function lines(text: string) {
  return text
    .split('\n')
    .map((line) => line.replace(/^\s*(\d+[.)]|[-*•])\s*/, '').trim())
    .filter(Boolean);
}

export function normalizeRequirementText(text: string) {
  return text
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[\p{P}\p{S}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

type Source = { file: string | null; page: number | null; addedBy: string };

function record(projectId: string, draft: Draft, source: Source): RequirementRecord {
  return {
    projectId,
    id: '',
    title: draft.title,
    text: draft.text,
    section: draft.section,
    type: /\b(within|seconds?|minutes?|load|secure)\b/i.test(draft.text)
      ? 'non-functional'
      : 'functional',
    status: 'pending-review',
    priority: null,
    origin: 'ai',
    confidence: draft.findings?.length ? 0.78 : 0.91,
    source: { file: source.file, section: source.file ? draft.section : null, page: source.page },
    original: null,
    addedBy: source.addedBy,
    addedAt: new Date().toISOString(),
    findings: (draft.findings ?? []).map((finding, index) => ({
      ...finding,
      n: index + 1,
      related: null,
      resolved: false,
    })),
    rewrite: draft.rewrite ?? null,
    rejectionReason: null,
    decidedBy: null,
    decidedAt: null,
    assigneeId: null,
    due: null,
    history: [event({ type: 'ai' }, 'drafted')],
  };
}

export function analyze(
  projectId: string,
  addedBy: string,
  input: { files: { name: string; pages: number }[] } | { text: string },
  known: string[],
) {
  const drafts: { draft: Draft; source: Source }[] = [];
  const seen = new Set(known.map(normalizeRequirementText));
  let duplicates = 0;
  if ('text' in input) {
    for (const line of lines(input.text)) {
      const normalized = normalizeRequirementText(line);
      if (seen.has(normalized)) {
        duplicates += 1;
        continue;
      }
      seen.add(normalized);
      drafts.push({ draft: typedDraft(line), source: { file: null, page: null, addedBy } });
    }
  } else {
    const candidates = fromFiles.slice(0, input.files.length * 3);
    const unused = candidates.filter((entry) => {
      const normalized = normalizeRequirementText(entry.text);
      if (seen.has(normalized)) {
        duplicates += 1;
        return false;
      }
      seen.add(normalized);
      return true;
    });
    for (const file of input.files) {
      unused.splice(0, 3).forEach((draft, index) => {
        drafts.push({ draft, source: { file: file.name, page: 2 + index * 3, addedBy } });
      });
    }
  }
  const pending = drafts.map(({ draft, source }) => record(projectId, draft, source));
  const findings = pending.flatMap((entry) => entry.findings);
  const result: AnalysisResult = {
    requirements: pending.length,
    duplicates,
    sections: new Set(pending.map((entry) => entry.section)).size,
    ambiguous: findings.filter((finding) => finding.kind === 'ambiguous').length,
    missingInformation: findings.filter((finding) => finding.kind === 'missing-information').length,
    contradictions: findings.filter((finding) => finding.kind === 'contradiction').length,
    rewrites: pending.filter((entry) => entry.rewrite).length,
  };
  return { pending, result };
}

const tooVague =
  /\b(easy|easily|fast|quickly|modern|well|user-friendly|nice|soon|secure|securely|timely|relevant|common|large|important)\b|بسرعة|بسهولة|بشكل\s+آمن|آمن(?:ة)?|جيد(?:اً|ة)?|مهم(?:ة)?|كبير(?:ة)?|شائع(?:ة)?|مناسب(?:ة)?|في\s+الوقت\s+المناسب/iu;

function sentence(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1).replace(/\.$/, '');
}

function isArabic(text: string) {
  return /[\u0600-\u06ff]/.test(text);
}

export function vagueReason(requirement: RequirementRecord) {
  const word = tooVague.exec(requirement.text)?.[0];
  if (!word || /\d/.test(requirement.text)) return null;
  if (isArabic(requirement.text)) {
    return `المتطلب غامض وغير قابل للاختبار بعد. حدّد معنى «${word}» بطريقة يمكن التحقق منها.`;
  }
  return `Too vague to test. Say what “${word.toLowerCase()}” means in a way someone can check.`;
}

export function draftScenarios(requirement: RequirementRecord) {
  const text = requirement.text.trim();
  const arabic = isArabic(text);
  const invalidCredentials =
    /\binvalid credentials\b|\bincorrect credentials\b|بيانات\s+اعتماد\s+غير\s+صالحة|بيانات\s+دخول\s+غير\s+صحيحة/iu.test(
      text,
    );
  const passwordRecovery =
    /\b(?:recover|reset|restore)\b.*\bpassword\b|\bpassword\b.*\b(?:recover|reset)\b|استعادة\s+كلمة\s+المرور|إعادة\s+تعيين\s+كلمة\s+المرور/iu.test(
      text,
    );
  const emailPasswordLogin =
    /\b(?:log\s*in|sign\s*in|authenticate)\b|تسجيل\s+الدخول/iu.test(text) &&
    /\bemail\b|البريد\s+الإلكتروني|البريد\s+الالكتروني/iu.test(text) &&
    /\bpassword\b|كلمة\s+المرور/iu.test(text);
  const restrictedAction =
    /\b(?:not allowed|unauthori[sz]ed|without permission|restricted action)\b|لا\s+يُسمح|غير\s+مصرّح|غير\s+مصرح|إجراء\s+غير\s+مسموح/iu.test(
      text,
    );

  if (invalidCredentials) {
    return [
      {
        title: arabic
          ? 'إظهار رسالة خطأ عند إدخال بيانات اعتماد غير صالحة'
          : 'Show an error for invalid credentials',
        description: arabic
          ? '1. الإجراء: أدخل بيانات اعتماد غير صالحة. | النتيجة المتوقعة: تُقدَّم محاولة تسجيل دخول ببيانات غير صالحة.\n2. الإجراء: أرسل بيانات الاعتماد. | النتيجة المتوقعة: يعرض النظام رسالة خطأ.'
          : '1. Action: Enter invalid credentials. | Expected: A sign-in attempt is submitted with invalid credentials.\n2. Action: Submit the credentials. | Expected: The system displays an error message.',
        type: 'negative' as const,
        precondition: null,
      },
    ];
  }

  if (passwordRecovery) {
    return [
      {
        title: arabic
          ? 'استعادة كلمة المرور عبر البريد الإلكتروني'
          : 'Recover a password through email',
        description: arabic
          ? '1. الإجراء: أدخل البريد الإلكتروني المرتبط بحساب المستخدم في طلب استعادة كلمة المرور. | النتيجة المتوقعة: يستقبل النظام طلب الاستعادة عبر البريد الإلكتروني.\n2. الإجراء: تابع إجراء الاستعادة من قناة البريد الإلكتروني. | النتيجة المتوقعة: يستطيع المستخدم متابعة استعادة كلمة المرور عبر البريد الإلكتروني.'
          : '1. Action: Enter the user account email in a password-recovery request. | Expected: The system accepts the recovery request through email.\n2. Action: Continue the recovery process through the email channel. | Expected: The user can continue recovering the password through email.',
        type: 'positive' as const,
        precondition: arabic
          ? 'يوجد حساب اختبار مرتبط بعنوان بريد إلكتروني.'
          : 'A test account has an associated email address.',
      },
    ];
  }

  if (emailPasswordLogin) {
    return [
      {
        title: arabic
          ? 'تسجيل الدخول ببريد إلكتروني وكلمة مرور صحيحة'
          : 'Log in with a valid email and password',
        description: arabic
          ? '1. الإجراء: أدخل البريد الإلكتروني وكلمة المرور المطابقين لحساب اختبار. | النتيجة المتوقعة: تُقدَّم بيانات اعتماد الحساب لتسجيل الدخول.\n2. الإجراء: أرسل طلب تسجيل الدخول. | النتيجة المتوقعة: يسمح النظام للمستخدم بتسجيل الدخول.'
          : '1. Action: Enter the email and matching password for a test account. | Expected: The account credentials are submitted for sign-in.\n2. Action: Submit the sign-in request. | Expected: The system allows the user to log in.',
        type: 'positive' as const,
        precondition: arabic
          ? 'يوجد حساب اختبار مسجل ببيانات دخول معروفة.'
          : 'A registered test account with known credentials is available.',
      },
    ];
  }

  if (restrictedAction) {
    return [
      {
        title: arabic
          ? 'منع المستخدم من تنفيذ إجراء غير مسموح'
          : 'Block an action the user is not allowed to perform',
        description: arabic
          ? '1. الإجراء: سجّل الدخول بحساب لا يملك صلاحية الإجراء. | النتيجة المتوقعة: تظهر صلاحيات الحساب المقيّدة لهذا الإجراء.\n2. الإجراء: حاول تنفيذ الإجراء المقيّد. | النتيجة المتوقعة: يمنع النظام تنفيذ الإجراء.'
          : '1. Action: Sign in with an account that lacks permission for the action. | Expected: The account has no permission for that action.\n2. Action: Attempt the restricted action. | Expected: The system prevents the action.',
        type: 'negative' as const,
        precondition: arabic
          ? 'يتوفر حساب اختبار لا يملك صلاحية الإجراء المقيّد.'
          : 'A test account without permission for the restricted action is available.',
      },
    ];
  }

  const description = arabic
    ? `1. الإجراء: نفّذ السلوك المذكور في المتطلب. | النتيجة المتوقعة: ${sentence(text)}.`
    : `1. Action: Perform the behavior stated in the requirement. | Expected: ${sentence(text)}.`;
  return [
    {
      title: requirement.title,
      description,
      type: 'positive' as const,
      precondition: null,
    },
  ];
}

export function testDataReason(scenario: ScenarioRecord) {
  if (scenario.testData.length || !scenario.precondition) return null;
  if (!/\b(already|existing|registered)\b|مسجل|مسجّلة|موجود(?:ة)?/iu.test(scenario.precondition)) {
    return null;
  }
  return `The AI needs ${sentence(scenario.precondition)} to test against. Add it as test data, then generate again.`;
}

export function draftTestCases(scenario: ScenarioRecord) {
  const steps = scenario.description
    .split(/\r?\n/)
    .map((line) =>
      line.match(
        /^\s*\d+[.)]\s*(?:Action:\s*|الإجراء:\s*)(.*?)\s*\|\s*(?:Expected:\s*|النتيجة المتوقعة:\s*)(.*?)\s*$/iu,
      ),
    )
    .filter((match): match is RegExpMatchArray => match !== null)
    .map((match) => [match[1] ?? '', match[2] ?? ''] as [string, string]);
  const caseSteps: [string, string][] = steps.length
    ? steps
    : [[`Follow the scenario: ${sentence(scenario.title)}.`, sentence(scenario.description)]];

  return [
    {
      title: scenario.title,
      type: scenario.type === 'negative' ? ('wrong-input' as const) : ('normal' as const),
      steps: caseSteps.map(([action, expected], index) => ({ n: index + 1, action, expected })),
    },
  ];
}
