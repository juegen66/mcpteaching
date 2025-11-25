/**
 * @file pdf-parse-debugging-disabled类型声明
 * @description 为pdf-parse-debugging-disabled包提供TypeScript类型定义，
 * 该包用于解析PDF文件并提取文本内容
 */

declare module 'pdf-parse-debugging-disabled' {
  /**
   * PDF解析结果的数据结构
   */
  interface PDFData {
    /** PDF文件的文本内容 */
    text: string;
    /** 总页数 */
    numpages: number;
    /** 渲染的页数 */
    numrender: number;
    /** PDF元信息对象 */
    info: any;
    /** PDF元数据 */
    metadata: any;
    /** PDF版本号 */
    version: string;
  }

  /**
   * 解析PDF文件
   * @param dataBuffer PDF文件的Buffer数据
   * @returns Promise<PDFData> 解析后的PDF数据
   */
  function pdf(dataBuffer: Buffer): Promise<PDFData>;
  export = pdf;
}
