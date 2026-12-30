/** 食盆挡住下巴，接球一瞬前爪与球在同一高度。 */
export default function toys({
  add
}) {
  add(
      "Bowl",
      [
        80,
        199,
        109,
        51
      ],
      `<path d="M91 212 L177 212 L184 236 Q181 246 135 246 Q87 245 85 236Z" fill="#67c3c6" stroke="#50343b" stroke-width="2.4"/>
  <ellipse cx="134" cy="213" rx="44" ry="10" fill="#ffefdb" stroke="#633939" stroke-width="2.2"/>
  <ellipse cx="134" cy="213" rx="37" ry="6.5" fill="#af5732"/>
  <path d="M89 232 Q116 241 182 233 Q177 246 128 244 Q90 243 89 232" fill="#2c808d" opacity=".68"/>
  <path d="M134 239 Q118 228 128 227 Q132 226 134 230 Q145 221 143 232Z" fill="#fffbf4"/>
  <path d="M96 223 l-2 6" stroke="#cafafd" stroke-width="4"/>`,
      {
        params: [
          "ParamFeed"
        ],
        fade: p => {
          return p.ParamFeed;
        }
      }
  );
  add(
      "Ball",
      [
        -21,
        -21,
        42,
        42
      ],
      `<circle r="18" fill="#fc795a" stroke="#6a3336" stroke-width="2.5"/>
    <path d="M-17 -1 Q1 -13 17 -4 L17 2 Q-2 -5 -17 6" fill="#ffde69"/>
    <circle r="17.4" fill="url(#gloss)"/><ellipse cx="-6" cy="-11" rx="4.2" ry="2.8" fill="#fff"/>`,
      {
        params: [
          "ParamPlay",
          "ParamBallX",
          "ParamBallY"
        ],
        fade: p => {
          return p.ParamPlay;
        },
        warp: (x, y, p) => {
          return [
            x + 186 + p.ParamBallX * 44,
            y + 222 - 85 * p.ParamBallY
          ];
        }
      }
  );
}
