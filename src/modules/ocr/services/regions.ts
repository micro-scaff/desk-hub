import type {
  Region
} from "sharp";

// PP-OCR's detector scores the inner band of each text line. Collect connected
// bands and restore their margins before passing them to the recognizer.
export function textRegions(scores: Float32Array, width: number, height: number): Region[] {
  const regions: Region[] = [];

  const stack = new Uint32Array(scores.length);

  for (let seed = 0; seed < scores.length; seed++) {
    if (scores[seed] < 0.3) {
      continue;
    }

    let left = width;

    let right = 0;

    let top = height;

    let bottom = 0;

    let count = 0;

    let pending = 0;

    let score = 0;

    function visit(index: number): void {
      if (scores[index] < 0.3) {
        return;
      }

      score += scores[index];
      count++;
      scores[index] = 0;
      stack[pending++] = index;
    }

    visit(seed);

    while (pending > 0) {
      const index = stack[--pending];

      const x = index % width;

      const y = Math.floor(index / width);

      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);

      if (x > 0) {
        visit(index - 1);
      }

      if (x < width - 1) {
        visit(index + 1);
      }

      if (y > 0) {
        visit(index - width);
      }

      if (y < height - 1) {
        visit(index + width);
      }
    }

    const boxWidth = right - left + 1;

    const boxHeight = bottom - top + 1;

    if (count < 10 || score / count < 0.5 || Math.min(boxWidth, boxHeight) < 3) {
      continue;
    }

    const padding = Math.round(0.8 * boxWidth * boxHeight / (boxWidth + boxHeight));

    left = Math.max(0, left - padding);
    top = Math.max(0, top - padding);
    regions.push({
      left,
      top,
      width: Math.min(width, right + padding + 1) - left,
      height: Math.min(height, bottom + padding + 1) - top
    });
  }

  return regions;
}

export function lineGroups(boxes: Region[]): Region[][] {
  const rows: Region[][] = [];

  const center = (box: Region): number => {
    return box.top + box.height / 2;
  };

  const sortedBoxes = boxes.toSorted((a, b) => {
    return center(a) - center(b);
  });

  for (const box of sortedBoxes) {
    const lastRow = rows.at(-1);

    const first = lastRow?.[0];

    if (first && center(box) - center(first) < Math.min(box.height, first.height) / 2) {
      lastRow.push(box);
    } else {
      rows.push([
        box
      ]);
    }
  }

  return rows.map(row => {
    return row.toSorted((a, b) => {
      return a.left - b.left;
    });
  });
}
