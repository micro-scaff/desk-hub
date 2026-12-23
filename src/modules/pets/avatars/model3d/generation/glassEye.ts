/**
 * 玻璃眼球的局部着色。瞳孔稍微偏上，眼底保留放射纹和折射光，眼睑投影覆盖上缘。
 */
const glassEye = `
vec3 eye(){
  vec2 p=local.xy;
  float rim=length(p);
  vec2 aim=p-vec2(-0.021,0.091);
  float pupil=length(aim*vec2(1.078,cat?0.917:0.965));
  float angle=atan(aim.y,aim.x+0.00001);
  float fiber=sin(42.0*angle+2.8*pupil)*sin(13.0*angle-pupil)+0.6*cos(31.0*angle);
  fiber*=1.0-smoothstep(0.05,0.22,fwidth(pupil));
  vec3 iris=mix(pigment*0.54,pigment*1.48+vec3(0.07,0.062,0.047),smoothstep(-0.11,0.915,-p.y));
  iris*=1.0+0.087*fiber*smoothstep(0.0,0.54,-p.y);
  iris=mix(vec3(0.064,0.037,0.067),iris,smoothstep(0.595,0.716,pupil+0.007*fiber));
  iris=mix(iris,vec3(0.091,0.051,0.068),smoothstep(0.824,0.986,rim));
  iris+=vec3(0.177,0.17,0.129)*softSpot(p,vec2(0.19,-0.65),vec2(0.47,0.246))*smoothstep(0.48,0.723,pupil);
  iris*=1.0-0.52*smoothstep(0.26,0.88,p.y);

  // 让窗光随球面弯曲，保留两颗清晰的高光点。
  vec2 window=vec2(p.x+0.134,p.y+0.27*p.x*p.x-0.523);
  float glow=1.0-smoothstep(0.76,1.09,length(window*vec2(1.47,3.55)));
  glow*=0.7+0.3*smoothstep(0.018,0.071,abs(window.x+0.019));
  iris+=vec3(0.168,0.189,0.244)*glow;
  iris+=vec3(0.113,0.117,0.152)*softSpot(p,vec2(-0.26,0.47),vec2(0.53,0.44));
  float spot=1.0-smoothstep(0.158,0.213,length(p-vec2(-0.316,0.337)));
  spot+=1.0-smoothstep(0.065,0.098,length(p-vec2(0.342,-0.386)));
  return mix(iris,vec3(1.0,1.0,0.986),spot);
}
`;

export default glassEye;
