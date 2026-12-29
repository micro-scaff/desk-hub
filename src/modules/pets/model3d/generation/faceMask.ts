/**
 * 脸部局部投影。花色、眼窝和腮红由曲面位置决定，随头骨一起运动。
 */
const faceMask = `
uniform float affection;

float softSpot(vec2 p,vec2 center,vec2 radii){
  vec2 v = (p - center) / radii;
  return exp(-dot(v,v));
}

vec3 face(vec3 base){
  vec2 p = vec2(abs(local.x),local.y);
  float front = smoothstep(0.0, 0.6, local.z);
  float fine = 0.004*sin(p.x*150.0+p.y*17.0) + 0.006*sin(p.x*42.0-p.y*47.0);
  float width = cat ? 0.046 : 0.034;
  float edge = width + 1.07*pow(max(0.0,0.35-p.y),2.0) - p.x;
  float mask = smoothstep(-0.025,0.025,edge+fine) * (1.0-smoothstep(0.15,0.32,p.y));
  if (cat){
    vec2 d = vec2(p.x,p.y+0.17);
    float cheeks = clamp(1.0-d.x*d.x,0.0,1.0);
    mask = max(mask,1.0-smoothstep(-0.07,0.075,p.y+0.52-0.23*cheeks+fine));
    if (pattern){
      float middle = length(vec2(p.x*10.8,(p.y-0.85)*2.4));
      float side = length(vec2((p.x-0.24-0.22*p.y)*12.6,(p.y-0.87)*2.96));
      float stripe = min(middle,side);
      for (int i=0;i<2;i++) {
        vec2 corner = vec2(p.x-1.0, p.y+0.17+0.19*float(i));
        stripe = min(stripe, length(vec2(corner.x*3.5,(corner.y-0.23*corner.x)*16.0)));
      }
      base = mix(base,ink, (1.0-smoothstep(0.89,1.055,stripe+fine*2.2))*0.88);
    }
  }else{
    if (pattern){
      float cap = 0.94 - length(vec2((p.x-0.84)*1.47,(p.y-0.55)*1.18));
      base = mix(base,ink,smoothstep(-0.04,0.04,cap+fine)*0.84);
      float spot = softSpot(p, vec2(0.43,0.222),vec2(0.091,0.048));
      base = mix(base,cream,smoothstep(0.12,0.45,spot)*front);
    }
    mask = max(mask,1.0-smoothstep(-0.065,0.045,p.y+0.36+0.12*p.x+fine));
  }
  base = mix(base,cream,mask*front);
  vec2 socket = (p-vec2(0.404,-0.10))/vec2(0.185,0.243);
  float shadow = exp(-dot(socket,socket)*0.71);
  float muzzle = softSpot(p,vec2(0.0,-0.36),vec2(0.34,0.18));
  vec2 cheek = p-vec2(0.57,-0.29);
  float blush = softSpot(cheek,vec2(0.0),vec2(0.15,0.087)+vec2(0.055,0.052)*affection);
  vec3 rose = mix(vec3(1.0,0.49,0.45),vec3(1.0,0.34,0.42),affection);
  base = mix(base,rose,(0.75+0.22*affection)*blush*front);
  if (affection>0.0){
    vec2 dash = vec2(abs(cheek.x-0.37*cheek.y),cheek.y);
    float shine = softSpot(dash,vec2(0.041,0.0),vec2(0.018,0.046));
    base = mix(base,vec3(1.0,0.88,0.77),0.9*shine*affection*front);
  }
  base *= 1.0-vec3(0.251,0.361,0.387)*front*(shadow+0.37*muzzle);
  if (!cat) base*=1.0-0.20*softSpot(p,vec2(0.89,0.28),vec2(0.205,0.52))*front;
  return base;
}
`;

export default faceMask;
