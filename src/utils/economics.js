/**
 * Mô hình cung – cầu tuyến tính dùng chung cho đồ thị và mô phỏng.
 *   Qd = dIntercept − dSlope × P
 *   Qs = sIntercept + sSlope × P
 * Mọi con số là đơn vị "nghìn đồng" và "sản phẩm" để đơn giản hóa.
 */

export const DEFAULT_PARAMS = { dIntercept: 120, dSlope: 2, sIntercept: 20, sSlope: 3 };

export const POLICY_META = {
  tax: {
    label: 'Thuế theo sản lượng',
    short: 'Thuế',
    unit: 'nghìn đồng / sản phẩm',
    hint: 'Thuế đơn vị đánh lên người bán, làm đường cung dịch lên.',
    min: 1,
    max: 30,
    step: 1,
    color: 'rust',
  },
  subsidy: {
    label: 'Trợ cấp theo sản lượng',
    short: 'Trợ cấp',
    unit: 'nghìn đồng / sản phẩm',
    hint: 'Trợ cấp đơn vị làm đường cung dịch xuống.',
    min: 1,
    max: 30,
    step: 1,
    color: 'blue',
  },
  ceiling: {
    label: 'Giá trần (giá tối đa)',
    short: 'Giá trần',
    unit: 'nghìn đồng / sản phẩm',
    hint: 'Mức giá cao nhất được phép bán, chỉ có tác động khi thấp hơn P*.',
    min: 1,
    max: 60,
    step: 1,
    color: 'gold',
  },
  floor: {
    label: 'Giá sàn (giá tối thiểu)',
    short: 'Giá sàn',
    unit: 'nghìn đồng / sản phẩm',
    hint: 'Mức giá thấp nhất được phép bán, chỉ có tác động khi cao hơn P*.',
    min: 1,
    max: 60,
    step: 1,
    color: 'blue',
  },
};

const round = (value, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;

export const qdAt = (params, p) =>
  Math.max(0, params.dIntercept - params.dSlope * p);

export const qsAt = (params, p) =>
  Math.max(0, params.sIntercept + params.sSlope * p);

export const priceIntercepts = (params) => ({
  demandPrice: params.dIntercept / params.dSlope,
  supplyPrice: -params.sIntercept / params.sSlope,
});

export function equilibrium(params) {
  const p = (params.dIntercept - params.sIntercept) / (params.dSlope + params.sSlope);
  return { P: round(p), Q: round(qdAt(params, p)) };
}

export function marketBase(params) {
  const eq = equilibrium(params);
  const { demandPrice, supplyPrice } = priceIntercepts(params);
  const cs = Math.max(0, 0.5 * (demandPrice - eq.P) * eq.Q);
  const ps = Math.max(0, 0.5 * (eq.P - supplyPrice) * eq.Q);
  const ed = -params.dSlope * (eq.P / eq.Q);
  const es = params.sSlope * (eq.P / eq.Q);
  return {
    ...eq,
    cs: round(cs),
    ps: round(ps),
    total: round(cs + ps),
    ed: round(ed, 3),
    es: round(es, 3),
    demandPrice: round(demandPrice),
    supplyPrice: round(supplyPrice),
  };
}

/**
 * Tính trạng thái sau chính sách. Trả về đầy đủ số liệu để hiển thị bảng so sánh.
 */
export function simulatePolicy(params, policy) {
  const base = marketBase(params);
  const { demandPrice, supplyPrice } = priceIntercepts(params);
  if (!policy || !policy.type || !Number.isFinite(Number(policy.value))) {
    return { base, after: null, binding: false, note: 'Chưa chọn chính sách.' };
  }
  const value = Number(policy.value);
  const denom = params.dSlope + params.sSlope;

  if (policy.type === 'tax') {
    const pd = (params.dIntercept - params.sIntercept + params.sSlope * value) / denom;
    const ps = pd - value;
    const q = qdAt(params, pd);
    const cs = 0.5 * (demandPrice - pd) * q;
    const psur = 0.5 * (ps - supplyPrice) * q;
    const gov = value * q;
    const total = cs + psur + gov;
    return {
      base,
      binding: true,
      after: {
        priceConsumer: round(pd),
        priceProducer: round(ps),
        quantity: round(q),
        cs: round(cs),
        ps: round(psur),
        gov: round(gov),
        total: round(total),
        dwl: round(base.total - total),
        consumerBurden: round(pd - base.P),
        producerBurden: round(base.P - ps),
        consumerShare: round((((pd - base.P) / value) * 100), 1),
        producerShare: round((((base.P - ps) / value) * 100), 1),
        measure: value,
      },
      note: 'Thuế làm đường cung dịch lên, sản lượng giảm và phát sinh tổn thất vô ích.',
    };
  }

  if (policy.type === 'subsidy') {
    const pd = (params.dIntercept - params.sIntercept - params.sSlope * value) / denom;
    const ps = pd + value;
    const q = qsAt(params, ps);
    const cs = 0.5 * (demandPrice - pd) * q;
    const psur = 0.5 * (ps - supplyPrice) * q;
    const gov = -value * q;
    const total = cs + psur + gov;
    return {
      base,
      binding: true,
      after: {
        priceConsumer: round(pd),
        priceProducer: round(ps),
        quantity: round(q),
        cs: round(cs),
        ps: round(psur),
        gov: round(gov),
        total: round(total),
        dwl: round(base.total - total),
        consumerBenefit: round(base.P - pd),
        producerBenefit: round(ps - base.P),
        measure: value,
      },
      note: 'Trợ cấp làm đường cung dịch xuống, sản lượng tăng nhưng ngân sách phải chi trả.',
    };
  }

  if (policy.type === 'ceiling') {
    if (value >= base.P) {
      return {
        base,
        after: null,
        binding: false,
        note: `Giá trần ${value} không thấp hơn giá cân bằng ${base.P} nên không ràng buộc thị trường.`,
      };
    }
    const qs = qsAt(params, value);
    const qd = qdAt(params, value);
    const q = Math.min(qs, qd);
    const cs = 0.5 * (demandPrice - value) * q;
    const psur = 0.5 * (value - supplyPrice) * q;
    const total = cs + psur;
    return {
      base,
      binding: true,
      after: {
        priceConsumer: value,
        priceProducer: value,
        quantity: round(q),
        cs: round(cs),
        ps: round(psur),
        gov: 0,
        total: round(total),
        dwl: round(base.total - total),
        shortage: round(qd - qs),
        demandAtCeiling: round(qd),
        supplyAtCeiling: round(qs),
        measure: value,
      },
      note: 'Giá trần thấp hơn giá cân bằng gây thiếu hụt hàng hóa.',
    };
  }

  if (policy.type === 'floor') {
    if (value <= base.P) {
      return {
        base,
        after: null,
        binding: false,
        note: `Giá sàn ${value} không cao hơn giá cân bằng ${base.P} nên không ràng buộc thị trường.`,
      };
    }
    const qs = qsAt(params, value);
    const qd = qdAt(params, value);
    const q = Math.min(qs, qd);
    const cs = 0.5 * (demandPrice - value) * q;
    const psur = 0.5 * (value - supplyPrice) * q;
    const total = cs + psur;
    return {
      base,
      binding: true,
      after: {
        priceConsumer: value,
        priceProducer: value,
        quantity: round(q),
        cs: round(cs),
        ps: round(psur),
        gov: 0,
        total: round(total),
        dwl: round(base.total - total),
        surplus: round(qs - qd),
        demandAtFloor: round(qd),
        supplyAtFloor: round(qs),
        measure: value,
      },
      note: 'Giá sàn cao hơn giá cân bằng tạo ra lượng hàng dư thừa.',
    };
  }

  return { base, after: null, binding: false, note: 'Loại chính sách chưa được hỗ trợ.' };
}

export function describeMarket(params) {
  const base = marketBase(params);
  const elastic = Math.abs(base.ed);
  let elasticityText;
  if (elastic > 1.02) elasticityText = 'cầu co giãn nhiều';
  else if (elastic < 0.98) elasticityText = 'cầu ít co giãn';
  else elasticityText = 'cầu co giãn đơn vị';
  return {
    headline: `Thị trường cân bằng tại P* = ${base.P} và Q* = ${base.Q}.`,
    points: [
      `Tại mức giá P* = ${base.P}, người mua muốn mua đúng ${base.Q} sản phẩm và người bán cũng muốn bán đúng ${base.Q} sản phẩm — không có áp lực tăng hay giảm giá.`,
      `Tại điểm cân bằng, |Ed| ≈ ${Math.abs(base.ed)} → ${elasticityText}. Độ dốc của hai đường quyết định mức nhạy cảm này.`,
      `Thặng dư ước tính: CS ≈ ${base.cs}, PS ≈ ${base.ps}, tổng thặng dư xã hội ≈ ${base.total} (đơn vị diện tích).`,
    ],
    base,
  };
}

export function explainParamChange(change, prev, next) {
  if (!change) return '';
  const prevEq = equilibrium(prev);
  const nextEq = equilibrium(next);
  const dP = nextEq.P - prevEq.P;
  const dQ = nextEq.Q - prevEq.Q;
  const dirP = dP > 0 ? 'tăng' : dP < 0 ? 'giảm' : 'không đổi';
  const dirQ = dQ > 0 ? 'tăng' : dQ < 0 ? 'giảm' : 'không đổi';
  const map = {
    dIntercept: {
      up: 'Cầu tăng (đường cầu dịch sang phải): người mua sẵn lòng mua nhiều hơn ở mọi mức giá',
      down: 'Cầu giảm (đường cầu dịch sang trái): người mua sẵn lòng mua ít hơn ở mọi mức giá',
    },
    dSlope: {
      up: 'Cầu trở nên ít co giãn hơn (đường cầu dốc hơn)',
      down: 'Cầu trở nên co giãn hơn (đường cầu thoải hơn)',
    },
    sIntercept: {
      up: 'Cung tăng (đường cung dịch sang phải): người bán sẵn lòng bán nhiều hơn',
      down: 'Cung giảm (đường cung dịch sang trái): người bán sẵn lòng bán ít hơn',
    },
    sSlope: {
      up: 'Cung trở nên co giãn hơn theo giá (đường cung thoải hơn)',
      down: 'Cung trở nên ít co giãn hơn theo giá (đường cung dốc hơn)',
    },
  };
  const up = change.delta > 0;
  const lead = map[change.key]?.[up ? 'up' : 'down'] || 'Tham số thay đổi';
  return `${lead}. Điểm cân bằng chuyển từ (Q = ${prevEq.Q}; P = ${prevEq.P}) sang (Q = ${nextEq.Q}; P = ${nextEq.P}): P* ${dirP}, Q* ${dirQ}.`;
}

export function policyNarrative(result) {
  const { base, after, policy, binding } = result;
  if (!policy || !after) {
    return {
      title: 'Chính sách chưa có tác động',
      paragraphs: [result.note],
    };
  }
  if (policy.type === 'tax') {
    return {
      title: 'Ai gánh thuế nhiều hơn?',
      paragraphs: [
        `Sau thuế, người mua trả P_D = ${after.priceConsumer} (cao hơn ${after.consumerBurden} so với giá cân bằng), người bán chỉ thực nhận P_S = ${after.priceProducer} (thấp hơn ${after.producerBurden}).`,
        `Người mua chịu khoảng ${after.consumerShare}% và người bán chịu khoảng ${after.producerShare}% gánh nặng thuế. Bên nào kém co giãn hơn sẽ chịu phần lớn hơn.`,
        `Sản lượng giao dịch giảm từ ${base.Q} còn ${after.quantity}; ngân sách thu được khoảng ${after.gov}, tổn thất vô ích khoảng ${after.dwl}.`,
      ],
    };
  }
  if (policy.type === 'subsidy') {
    return {
      title: 'Trợ cấp được chia thế nào?',
      paragraphs: [
        `Người mua chỉ trả ${after.priceConsumer} (giảm ${after.consumerBenefit}), người bán nhận ${after.priceProducer} (tăng ${after.producerBenefit}).`,
        `Sản lượng tăng từ ${base.Q} lên ${after.quantity}. Ngân sách phải chi khoảng ${Math.abs(after.gov)} cho khoản trợ cấp này.`,
        `Tổng thặng dư xã hội thay đổi khoảng ${after.dwl > 0 ? `-${after.dwl}` : Math.abs(after.dwl)} do chi phí trợ cấp vượt phần lợi ích tăng thêm.`,
      ],
    };
  }
  if (policy.type === 'ceiling') {
    return {
      title: 'Giá trần gây thiếu hụt',
      paragraphs: [
        `Ở mức giá trần ${after.measure}, người mua muốn mua ${after.demandAtCeiling} nhưng người bán chỉ cung ứng ${after.supplyAtCeiling}.`,
        `Lượng hàng thực tế giao dịch chỉ còn ${after.quantity}, thiếu hụt khoảng ${after.shortage} sản phẩm.`,
        `Người mua được hưởng giá thấp hơn nhưng không phải ai cũng mua được hàng; tổng thặng dư xã hội giảm khoảng ${after.dwl}.`,
      ],
    };
  }
  return {
    title: 'Giá sàn gây dư thừa',
    paragraphs: [
      `Ở mức giá sàn ${after.measure}, người bán muốn bán ${after.supplyAtFloor} nhưng người mua chỉ muốn mua ${after.demandAtFloor}.`,
      `Lượng hàng giao dịch thực tế bị giới hạn ở ${after.quantity}, dư thừa khoảng ${after.surplus} sản phẩm.`,
      `Người bán được giá cao hơn nhưng không bán hết hàng; tổng thặng dư xã hội giảm khoảng ${after.dwl} so với cân bằng tự do.`,
    ],
  };
}

export function answerIsNum(value) {
  if (value === undefined || value === null || String(value).trim() === '') return false;
  const normalized = String(value).replace(/\s/g, '').replace(',', '.');
  return Number.isFinite(Number(normalized));
}

export function checkAnswer(question, given) {
  if (given === undefined || given === null || String(given).trim() === '') {
    return { correct: false, empty: true };
  }
  if (question.type === 'mc') {
    return { correct: String(given).trim() === String(question.answer).trim(), empty: false };
  }
  const normalized = String(given).trim().replace(/\s/g, '').replace(',', '.');
  const value = Number(normalized);
  if (!Number.isFinite(value)) return { correct: false, empty: false, invalid: true };
  const tolerance = Number(question.tolerance ?? 0.01);
  return { correct: Math.abs(value - Number(question.answer)) <= tolerance + 1e-9, empty: false, value };
}

export function autoGrade(exercise, answers = {}) {
  let score = 0;
  let maxScore = 0;
  const perQuestion = (exercise.questions || []).map((q) => {
    const given = answers[q.id];
    const result = checkAnswer(q, given);
    if (result.correct) score += q.points;
    maxScore += q.points;
    return { id: q.id, given, expected: q.answer, ...result, points: result.correct ? q.points : 0 };
  });
  return {
    score: round(score),
    maxScore: maxScore || exercise.maxScore || 10,
    perQuestion,
  };
}

export function scoreTone(score, max) {
  if (score === null || score === undefined || !max) return 'neutral';
  const ratio = score / max;
  if (ratio >= 0.8) return 'success';
  if (ratio >= 0.5) return 'warning';
  return 'danger';
}
