/**
 * 单张图片的输入字节上限，读取文件前和主进程解码前各检查一次。
 */
const markdownImageLimit = 16 * 1024 * 1024;

export default markdownImageLimit;
