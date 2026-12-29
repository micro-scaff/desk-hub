import {
  Color,
  ShaderMaterial
} from "three";

import type IModel from "../types/IModel";
import faceMask from "./faceMask";
import glassEye from "./glassEye";

const finishId = {
  coat: 0,
  face: 1,
  eye: 2,
  nose: 3,
  ear: 4,
  tail: 5,
  paw: 6,
  body: 7,
  muzzle: 8,
  line: 9,
  bowl: 10,
  brow: 11,
  limb: 12
};

const vertexShader = `
uniform float flexion;
varying vec3 local;
varying vec3 nrm;
varying vec2 coord;
void main(){
  local=position;
  vec3 surface=normal;
  if (flexion!=0.0){
    float bend=1.0-position.y*position.y;
    local.z+=flexion*bend*bend;
    surface.y+=4.0*flexion*position.y*bend*normal.z;
  }
  nrm=normalize(normalMatrix*surface);
  coord=uv;
  gl_Position=projectionMatrix * modelViewMatrix * vec4(local,1.0);
}
`;

const fragmentShader = `
uniform vec3 pigment;
uniform vec3 ink;
uniform vec3 cream;
uniform vec3 ears;
uniform int finish;
uniform bool cat;
uniform bool pattern;
varying vec3 local;
varying vec3 nrm;
varying vec2 coord;
${faceMask}
${glassEye}

vec3 coat(){
  vec3 c=pigment;
  if (finish==${finishId.face}) return face(c);
  if (finish==${finishId.ear}) {
    if (cat){
      float bowl=length(vec2(local.x*1.46/(1.0-0.59*local.y),local.y*1.12));
      vec3 pink=ears*mix(vec3(0.92,0.66,0.61),vec3(1.0,0.92,0.89),smoothstep(0.0,1.0,bowl));
      c=mix(c,pink,(1.0-smoothstep(0.71,0.89,bowl))*smoothstep(0.0,0.2,local.z));
    }
    if (!cat) {
      float fold=softSpot(vec2(abs(local.x),local.y),vec2(0.49,-0.13),vec2(0.21,0.75));
      c*=1.0-0.16*fold*smoothstep(0.0,0.82,local.z);
    }
    c*=1.0-0.24*smoothstep(0.1,1.0,-local.z);
  }else if (finish==${finishId.tail}){
    float t=coord.x;
    if (pattern&&cat){
      float ring=smoothstep(0.25,0.55,cos(6.283*4.5*t));
      c=mix(c,ink,0.80*ring);
    }
    if (pattern&&!cat) c=mix(c,ink,0.52);
    c=mix(c,cream,smoothstep(0.74,0.78,t));
    c*=0.72+0.28*smoothstep(0.1,0.65,t);
  }else if (finish==${finishId.paw}){
    float groove=abs(abs(local.x)-0.285);
    c*=1.0-0.198*(1.0-smoothstep(0.0,0.086,groove))*smoothstep(0.65,0.99,local.z);
    c*=1.0-0.32*smoothstep(0.16,1.0,local.y);
    vec2 pad=vec2(abs(local.x),local.z);
    float beans=softSpot(pad,vec2(0.0,-0.21),vec2(0.367,0.28));
    beans+=softSpot(pad,vec2(0.426,0.224),vec2(0.121,0.184));
    beans+=softSpot(pad,vec2(0.0,0.356),vec2(0.143,0.156));
    c=mix(c,vec3(1.0,0.674,0.643),smoothstep(0.22,0.48,beans)*smoothstep(0.59,0.73,-local.y));
  }else if (finish==${finishId.body}){
    c=mix(c,cream,smoothstep(0.51,0.63,local.z+0.07*local.y));
    c*=1.0-vec3(0.32,0.393,0.44)*smoothstep(-0.56,0.57,local.y);
    c+=0.116*smoothstep(1.0,1.11,local.z);
    c*=1.0-0.357*softSpot(vec2(abs(local.x),local.y),vec2(0.50,-0.51),vec2(0.263,0.76));
  }else if (finish==${finishId.muzzle}){
    c*=1.0-0.26*softSpot(local.xy,vec2(0.0,0.43),vec2(0.42,0.61));
  }else if (finish==${finishId.brow}){
    c=mix(c,cream,0.57);
  }else if (finish==${finishId.limb}){
    if (pattern&&!cat) c=mix(c,ink,smoothstep(-0.36,-0.09,local.y+0.091*cos(4.2*local.x))*0.45);
    c*=1.0-vec3(0.37,0.415,0.41)*smoothstep(-0.14,0.92,local.y);
    c*=1.0-0.27*smoothstep(0.52,0.96,-local.y);
  }
  return c;
}

void main(){
  if (finish==${finishId.eye}){
    gl_FragColor=vec4(eye(),1.0);
    return;
  }
  vec3 n=normalize(nrm);
  vec3 key=normalize(vec3(-0.57,0.86,0.58));
  float light=dot(n,key);
  vec3 c=coat();
  float diffuse=smoothstep(-0.88,0.96,light);
  vec3 shade=mix(vec3(0.701,0.542,0.534),vec3(1.0,0.989,0.995),diffuse);
  float velvet=pow(1.0-clamp(n.z,0.0,1.0),2.2);
  float rim=smoothstep(-0.42,0.86,dot(n,normalize(vec3(0.82,0.57,-0.12))));
  vec3 color=c*shade;
  color+=mix(c*vec3(0.128,0.091,0.08),vec3(0.26,0.26,0.26),rim)*velvet;
  color+=vec3(0.11,0.115,0.13)*rim*rim;
  float spec=max(0.0,dot(n,normalize(key+vec3(0.,0.,1.))));
  if (finish==${finishId.nose}||finish==${finishId.bowl}){
    color+=vec3(0.32,0.28,0.26)*pow(spec,36.0);
  }else if (finish!=${finishId.line}){
    vec3 grain=fract(local*vec3(25.77,28.16,73.31));
    float fleck=fract(161.51*dot(grain,grain.yzx));
    color+=(fleck-0.50)*0.025+0.038*pow(spec,5.0);
  }
  color-=0.084*log(1.0+exp(12.0*(color-1.0)));
  gl_FragColor=vec4(color,1.0);
}
`;

/**
 * 共用同一着色程序，局部坐标控制材质。色板和着色计算使用显示色空间。
 * @param model 已验证的外观配置。
 * @param cat 是否为猫。
 * @param color 部位底色。
 * @param finish 对应的表面特征。
 * @returns 由单个部件负责释放的材质。
 */
export default function material(model: IModel, cat: boolean, color: string, finish: keyof typeof finishId): ShaderMaterial {
  function swatch(hex: string): {value: Color} {
    return {
      value: new Color(hex).convertLinearToSRGB()
    };
  }

  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      flexion: {
        value: 0
      },
      affection: {
        value: 0
      },
      pigment: swatch(color),
      ink: swatch(model.ink),
      cream: swatch(model.chest),
      ears: swatch(model.ears),
      pattern: {
        value: model.pattern
      },
      cat: {
        value: cat
      },
      finish: {
        value: finishId[finish]
      }
    }
  });
}
