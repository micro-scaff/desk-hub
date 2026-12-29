interface ISchema {
  version: number;
  valid: (value: unknown) => boolean;
  migrate?: (version: number, value: unknown) => unknown;
}

interface IStored {
  version: number;
  parameters: unknown;
}

/**
 * 校验当前配置，仅将明确支持的旧版本转换为新配置，未知版本不覆盖。
 * @param schema 卡通外观的存档规则。
 * @param stored 待检查的存档。
 * @returns 可提交的配置，无法识别时返回空。
 */
export default function resolveConfig(schema: ISchema, stored?: IStored): IStored | undefined {
  if (!stored || !Number.isSafeInteger(stored.version) || stored.version < 1 || stored.version > schema.version) {
    return;
  }

  if (stored.version === schema.version) {
    return schema.valid(stored.parameters) ? stored : undefined;
  }

  const parameters = schema.migrate?.(stored.version, stored.parameters);

  return parameters !== undefined && schema.valid(parameters) ? {
    version: schema.version,
    parameters
  } : undefined;
}
