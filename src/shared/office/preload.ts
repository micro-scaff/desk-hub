import {
  ipcRenderer
} from "electron";

interface IEngineStatus {
  ready: boolean;
  detail: string;
}

/** 渲染页只可传入文档内容和文件名，转换程序、临时目录、输出位置由主进程选择。 */
const office = {
  status: (): Promise<IEngineStatus> => {
    return ipcRenderer.invoke("office:status");
  },
  convert: (id: string, name: string, bytes: Uint8Array): Promise<Uint8Array> => {
    return ipcRenderer.invoke("office:convert", id, name, bytes);
  },
  cancel: (id: string): Promise<void> => {
    return ipcRenderer.invoke("office:cancel", id);
  },
  save: (name: string, bytes: Uint8Array): Promise<boolean> => {
    return ipcRenderer.invoke("office:save", name, bytes);
  },
  beginFolder: (): Promise<string | null> => {
    return ipcRenderer.invoke("office:begin-folder");
  },
  write: (token: string, name: string, bytes: Uint8Array): Promise<void> => {
    return ipcRenderer.invoke("office:write", token, name, bytes);
  },
  endFolder: (token: string, success?: boolean): Promise<void> => {
    return ipcRenderer.invoke("office:end-folder", token, success);
  }
};

export default office;
