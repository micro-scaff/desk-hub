import {
  ipcRenderer
} from "electron";

const markdown = {
  openImages: (): Promise<void> => {
    return ipcRenderer.invoke("markdown:open-images");
  },
  openLink: (url: string): Promise<void> => {
    return ipcRenderer.invoke("markdown:open-link", url);
  },
  saveImage: (bytes: Uint8Array): Promise<string> => {
    return ipcRenderer.invoke("markdown:save-image", bytes);
  },
  readImage: (path: string): Promise<Uint8Array> => {
    return ipcRenderer.invoke("markdown:read-image", path);
  }
};

export default markdown;
