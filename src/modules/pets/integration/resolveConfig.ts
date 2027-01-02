/** 仅校验当前版本的宠物外观，不进行版本转换。 */
interface ISchema {
  version: number;
  valid: (value: unknown) => boolean;
}

interface IStored {
  version: number;
  parameters: unknown;
}

/**
 * 校验版本号和外观内容，拒绝早期与未知版本。
 * @param schema 卡通外观的存档规则。
 * @param stored 待检查的存档。
 * @returns 可提交的配置，无法识别时返回空。
 */
export default function resolveConfig(schema: ISchema, stored?: IStored): IStored | undefined {
  return stored?.version === schema.version && schema.valid(stored.parameters) ? stored : undefined;
}
