/** Whiteboard 的组件参数。 */
interface IProps {
  inline: boolean;
  close: () => void;
  create: (file: Blob) => void;
}

export type { IProps as default };
