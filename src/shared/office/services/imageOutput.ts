import type {
  IOfficeOutput
} from "../types";
import renderImages from "./renderImages";

const imageOutput: IOfficeOutput = {
  kind: "images",
  async render(item, pages, options, task, emit) {
    const {
      default: withPdf
    } = await import("@/shared/pdf/utils/withPdf");

    await withPdf(item.file, task.signal, pdf => {
      return renderImages(pdf, pages, options, task, emit);
    });
  }
};

export default imageOutput;
