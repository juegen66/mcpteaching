/**
 * @file 日志美化工具
 * @description 提供统一的标题日志输出，便于在终端中快速定位关键信息
 */
import chalk from "chalk";

/**
 * 输出带有等号填充的彩色标题
 * @param message 需要打印的标题内容
 */
export function logTitle(message: string) {
    const totalLength = 80;
    const messageLength = message.length;
    const padding = Math.max(0, totalLength - messageLength - 4); // 4 for the "=="
    const paddedMessage = `${'='.repeat(Math.floor(padding / 2))} ${message} ${'='.repeat(Math.ceil(padding / 2))}`;
    console.log(chalk.bold.cyanBright(paddedMessage));
}
