export interface CountryPhoneRule {
  dial_code: string;
  phone_min_digits: number;
  phone_max_digits: number;
}

export const COUNTRY_PHONE_RULES: Record<string, CountryPhoneRule> = {
  UG: { dial_code: "+256", phone_min_digits: 9, phone_max_digits: 9 },
  KE: { dial_code: "+254", phone_min_digits: 9, phone_max_digits: 9 },
  TZ: { dial_code: "+255", phone_min_digits: 9, phone_max_digits: 9 },
  RW: { dial_code: "+250", phone_min_digits: 9, phone_max_digits: 9 },
  SS: { dial_code: "+211", phone_min_digits: 9, phone_max_digits: 9 },
  BI: { dial_code: "+257", phone_min_digits: 8, phone_max_digits: 8 },
  NG: { dial_code: "+234", phone_min_digits: 10, phone_max_digits: 10 },
  GH: { dial_code: "+233", phone_min_digits: 9, phone_max_digits: 9 },
  ZA: { dial_code: "+27", phone_min_digits: 9, phone_max_digits: 9 },
  GB: { dial_code: "+44", phone_min_digits: 10, phone_max_digits: 10 },
  US: { dial_code: "+1", phone_min_digits: 10, phone_max_digits: 10 },
  CA: { dial_code: "+1", phone_min_digits: 10, phone_max_digits: 10 },
  DE: { dial_code: "+49", phone_min_digits: 10, phone_max_digits: 11 },
  IN: { dial_code: "+91", phone_min_digits: 10, phone_max_digits: 10 },
};

export function enrichNationality<
  T extends {
    code: string;
    dial_code?: string | null;
    phone_min_digits?: number | null;
    phone_max_digits?: number | null;
  },
>(row: T) {
  const fallback = COUNTRY_PHONE_RULES[row.code] ?? {
    dial_code: "+256",
    phone_min_digits: 7,
    phone_max_digits: 12,
  };
  return {
    ...row,
    dial_code: row.dial_code ?? fallback.dial_code,
    phone_min_digits: row.phone_min_digits ?? fallback.phone_min_digits,
    phone_max_digits: row.phone_max_digits ?? fallback.phone_max_digits,
  };
}
