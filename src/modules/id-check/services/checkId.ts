import t from "@/i18";

// GB 11643—1999 的位置权重，末位可为 X。仅验证结构，不查验号码是否实际签发。
const weights = [
  7,
  9,
  10,
  5,
  8,
  4,
  2,
  1,
  6,
  3,
  7,
  9,
  10,
  5,
  8,
  4,
  2
];

interface ICheck {
  error?: string;
  birth?: string;
  gender?: string;
}

/**
 * 按顺序校验居民身份证号码的格式、出生日期和校验码。
 * @param value 待校验的 18 位号码。
 * @param today 北京时间的当天日期，用于排除未来出生日期。
 * @returns 首个校验错误，或通过校验后提取的出生日期和性别。
 */
export default function checkId(value: string, today: string): ICheck {
  if (!(/^[1-9]\d{16}[0-9X]$/iu).test(value)) {
    return {
      error: t("id-check:invalidFormat")
    };
  }

  const birth = `${value.slice(6, 10)}-${value.slice(10, 12)}-${value.slice(12, 14)}`;

  const date = new Date(birth);

  // 日期构造器会把 2 月 30 日归入 3 月，必须按原字符串回验。
  if (birth.startsWith("0000") || birth > today || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== birth) {
    return {
      error: t("id-check:invalidBirth")
    };
  }

  const sum = weights.reduce((total, weight, index) => {
    return total + Number(value[index]) * weight;
  }, 0);

  if ("10X98765432"[sum % 11] !== value[17].toUpperCase()) {
    return {
      error: t("id-check:invalidChecksum")
    };
  }

  return {
    birth,
    gender: t(Number(value[16]) % 2 ? "id-check:male" : "id-check:female")
  };
}
