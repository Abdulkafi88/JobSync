import { middleOf } from "@/lib/levels";
import * as T from "three";

/**
 * The moving pages behind the headline and the stack behind the score.
 * 100 sheets, one per point. The extra sheet carries the user's own resume.
 */
export type SceneView = "input" | "wait" | "results";

export interface PagesScene {
  /** Fly the sheets (input) or stack them (wait, results) */
  mode(view: SceneView, instant?: boolean): void;
  /** How many sheets in the stack are in color, 0 to 100 */
  lit(count: number): void;
  /** Draw this resume text on the front sheet */
  resume(text: string): void;
  dispose(): void;
}

interface SceneOptions {
  stage: HTMLElement;
  /** Holds one name per level, placed beside the stack */
  levels: HTMLElement;
  headline: HTMLElement;
  sub: HTMLElement;
  onLost: () => void;
}

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => {
  x = clamp((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const easeIO = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const rnd = (
  (n: number) => () =>
    (n = (n * 16807) % 2147483647) / 2147483647
)(4127);

/* Shown on the front sheet until the user adds their own resume */
const RESUME = `Maya Lindqvist
Frontend developer

Experience
Frontend developer, Harbor & Pine
2023 to now
- Built the store checkout in React and TypeScript
- Connected product pages to REST APIs
- Made 40 templates responsive from phone to desktop

Junior web developer, Studio Kettle
2021 to 2023
- Coded client sites in HTML, CSS and JavaScript
- Reviewed pull requests and kept the Git history tidy

Education
BSc Computer Science, Lund, 2021

Skills
React, TypeScript, JavaScript, HTML, CSS, REST APIs, Git, responsive design`;

/* ---------- resume artwork: red = ink, green = accent, blue = highlight ---------- */
const CW = 768,
  CH = 1086,
  INK = "#f00",
  ACC = "#0f0",
  HI = "#00f";
const LINES = [
  "Led the redesign of the weekly planning tool",
  "Cut page load time from 4.1 s to 1.6 s",
  "Wrote the pattern library used by five teams",
  "Ran interviews with 30 regular customers",
  "Moved reporting from spreadsheets to one page",
  "Trained two new colleagues each spring",
  "Planned releases with support and sales",
  "Kept the service running through peak season",
  "Set up tests for every payment path",
  "Drew the first maps for the walking guide",
];
function pen(c: CanvasRenderingContext2D) {
  let li = 0;
  const p = {
    t(s, x, y, size, w = 500, col = INK, fam = "Hanken Grotesk", al: CanvasTextAlign = "left") {
      c.fillStyle = col;
      c.font = `${w} ${size}px "${fam}"`;
      c.textAlign = al;
      c.fillText(s, x, y);
    },
    big(s, x, y, size, col = INK) {
      p.t(s, x, y, size, 800, col, "Archivo");
    },
    fit(s, x, y, w, col = INK) {
      c.font = '800 100px "Archivo"';
      const z = (100 * w) / c.measureText(s).width;
      p.big(s, x, y, z, col);
      return z;
    },
    r(x, y, w, h, col = INK) {
      c.fillStyle = col;
      c.fillRect(x, y, w, h);
    },
    dot(x, y, r, col = INK) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    },
    lines(x, y, w, n, size = 17) {
      for (let i = 0; i < n; i++) {
        let s = LINES[(li++ * 3) % LINES.length];
        c.font = `400 ${size}px "Hanken Grotesk"`;
        while (c.measureText(s).width > w - 16 && s.includes(" ")) s = s.slice(0, s.lastIndexOf(" "));
        p.r(x, y - 6, 6, 3);
        p.t(s, x + 16, y, size, 400);
        y += size * 1.6;
      }
      return y;
    },
    job(x, y, w, role, org, when, n = 3) {
      p.t(role, x, y, 24, 600);
      p.t(org + ", " + when, x, y + 27, 17, 500);
      return p.lines(x, y + 60, w, n) + 26;
    },
    face(x, y, r, bg, fg) {
      c.save();
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.clip();
      p.r(x - r, y - r, 2 * r, 2 * r, bg);
      p.dot(x, y - r * 0.12, r * 0.36, fg);
      p.dot(x, y + r * 1.02, r * 0.7, fg);
      c.restore();
    },
  };
  return p;
}
const ART = [
  null,
  (p) => {
    p.r(0, 0, CW, 330, ACC);
    p.big("Ines", 52, 150, 120);
    p.big("Okafor", 52, 268, 120);
    p.t("Product designer", 52, 390, 30, 600);
    p.t("Leeds", 716, 390, 20, 500, INK, "Hanken Grotesk", "right");
    p.r(52, 420, 664, 3);
    let y = p.job(52, 480, 400, "Senior designer", "Tallow Maps", "2021 to now", 4);
    y = p.job(52, y, 400, "Designer", "Open Orchard", "2017 to 2021", 3);
    p.job(52, y, 400, "Assistant", "Plume Press", "2015 to 2017", 2);
    p.t("Skills", 500, 480, 24, 600);
    ["Research", "Prototyping", "Type", "Maps", "Workshops"].forEach((s, i) => {
      p.r(500, 506 + i * 46, 216, 34, i % 2 ? ACC : INK);
      p.t(s, 512, 529 + i * 46, 18, 600, i % 2 ? INK : HI);
    });
    p.t("Education", 500, 800, 24, 600);
    p.t("BA Graphic Design", 500, 832, 17);
    p.t("Reading, 2015", 500, 858, 17);
  },
  (p) => {
    p.r(0, 0, 262, CH, ACC);
    p.face(131, 150, 88, INK, HI);
    p.t("Contact", 40, 310, 22, 600);
    ["Tomas Reyes", "Porto", "English, Spanish"].forEach((s, i) => p.t(s, 40, 342 + i * 27, 17));
    p.t("Skills", 40, 470, 22, 600);
    ["Python", "SQL", "Statistics", "Charts", "Writing"].forEach((s, i) => {
      p.t(s, 40, 506 + i * 56, 17);
      p.r(40, 516 + i * 56, 182, 8, HI);
      p.r(40, 516 + i * 56, [160, 140, 170, 110, 90][i], 8);
    });
    p.big("Tomas", 306, 140, 92);
    p.big("Reyes", 306, 228, 92);
    p.t("Data analyst", 308, 284, 28, 600);
    p.r(308, 312, 408, 3);
    let y = p.job(308, 372, 408, "Data analyst", "Blue Heron Rail", "2022 to now", 4);
    y = p.job(308, y, 408, "Junior analyst", "Mossbank", "2019 to 2022", 4);
    p.job(308, y, 408, "Intern", "City Water Works", "2018", 2);
  },
  (p) => {
    p.fit("Aiko", 44, 250, 680);
    p.fit("Marsh", 44, 428, 680);
    p.r(44, 470, 680, 10);
    p.t("Architect", 44, 524, 30, 600);
    p.t("Rotterdam", 724, 524, 22, 500, INK, "Hanken Grotesk", "right");
    [
      ["2020", "Project architect", "Kade Nine"],
      ["2016", "Architect", "Low Field"],
      ["2013", "Assistant", "Ostrom"],
    ].forEach(([a, b, c], i) => {
      const y = 600 + i * 152;
      p.r(44, y - 34, 680, 2);
      p.big(a, 44, y + 18, 50, ACC);
      p.t(b, 280, y, 24, 600);
      p.t(c, 724, y, 18, 500, INK, "Hanken Grotesk", "right");
      p.lines(280, y + 36, 440, 3);
    });
  },
  (p) => {
    p.big("Jonah", 52, 140, 88);
    p.big("Whitlock", 52, 226, 88);
    p.t("Nurse and team lead", 52, 280, 28, 600);
    p.face(626, 166, 90, ACC, INK);
    p.r(72, 350, 5, 650);
    let y = 370;
    [
      ["Team lead", "St Brannock", "2021 to now"],
      ["Ward nurse", "St Brannock", "2017 to 2021"],
      ["Community nurse", "Fen District", "2014 to 2017"],
      ["Student nurse", "Hull", "2011 to 2014"],
    ].forEach((a) => {
      p.dot(74, y - 8, 15, ACC);
      p.dot(74, y - 8, 7);
      y = p.job(124, y, 560, ...a, 2) + 16;
    });
  },
  (p) => {
    p.r(0, 0, CW, 470);
    p.big("Leila", 48, 170, 136, HI);
    p.big("Haddad", 48, 302, 136, HI);
    p.t("Marketing manager", 52, 384, 32, 600, ACC);
    p.t("Lyon", 52, 424, 22, 500, HI);
    [
      ["Growth", "34%"],
      ["Events", "18"],
      ["Team", "6"],
    ].forEach(([a, b], i) => {
      p.big(b, 48 + i * 232, 570, 58);
      p.t(a, 50 + i * 232, 604, 18, 600);
    });
    p.r(48, 640, 672, 3);
    p.job(48, 692, 312, "Manager", "Quill Foods", "2020 to now", 5);
    p.job(400, 692, 312, "Specialist", "Northlight", "2016 to 2020", 5);
    p.r(48, 960, 672, 60, ACC);
    p.t("French, English, Arabic", 68, 999, 22, 600);
  },
  (p) => {
    p.t("Samuel Adeyemi", 48, 92, 34, 600);
    p.t("Mechanical engineer, Bristol", 48, 126, 20);
    let y = p.job(48, 200, 320, "Lead engineer", "Calder Pumps", "2019 to now", 4);
    p.job(48, y, 320, "Engineer", "Ridge Cycle", "2014 to 2019", 4);
    y = p.job(400, 200, 320, "Education", "MEng, Bath", "2014", 2);
    p.t("Skills", 400, y + 6, 24, 600);
    ["CAD", "Thermal design", "Testing", "Costing"].forEach((s, i) => p.t(s, 400, y + 42 + i * 28, 18));
    p.r(0, 650, CW, 436, ACC);
    p.fit("SA", 40, 1040, 690);
  },
  (p) => {
    p.t("Clara Nyström", 384, 130, 62, 600, INK, "Hanken Grotesk", "center");
    p.t("Teacher of chemistry", 384, 176, 26, 500, INK, "Hanken Grotesk", "center");
    p.r(48, 216, 672, 4);
    p.r(48, 226, 672, 1.5);
    let y = 290;
    [
      ["Head of science", "Alder School", "2020 to now"],
      ["Teacher", "Alder School", "2015 to 2020"],
      ["Teacher", "Vik Upper School", "2011 to 2015"],
    ].forEach((a) => {
      p.r(48, y - 24, 150, 34, ACC);
      p.t(a[2].slice(0, 4), 62, y, 22, 600);
      y = p.job(236, y, 480, ...a, 3) + 22;
    });
    p.r(48, y - 20, 672, 2);
    p.t("Outside work", 48, y + 24, 24, 600);
    p.lines(236, y + 24, 480, 3);
  },
];
const SECTIONS =
  /\b(summary|profile|objective|about( me)?|education|coursework|experience|employment|work history|projects?|skills|technologies|certifications?|certificates|awards?|honou?rs|achievements|leadership|activities|volunteer(ing)?|publications|languages|interests|references)$/i;
/** Section titles, such as "Work Experience" or "TECHNICAL SKILLS:" */
const isHeading = (line: string) =>
  line.length < 40 && line.split(/\s+/).length <= 4 && !/^[-•\d]|[,|]/.test(line) && SECTIONS.test(line.replace(/:$/, ""));
function drawCv(c, text) {
  const p = pen(c),
    L = text.split("\n").map((s) => s.trim());
  while (L.length && !L[0]) L.shift();
  p.r(0, 0, CW, CH, "#000");
  p.r(0, 0, CW, 26, ACC);
  const name = (L.shift() || "Your resume").slice(0, 40);
  c.font = '800 80px "Archivo"';
  const size = Math.min(76, (80 * 664) / c.measureText(name).width);
  p.big(name, 48, 124, size);
  const flow = (z: number, paint = false) => {
    let y = 176,
      first = true;
    const put = (t: string, size: number, w: number, col = INK) => paint && y < CH - 40 && p.t(t, 48, y, size, w, col);
    const wrap = (text: string, size: number, weight: number, step: number) => {
      c.font = `${weight} ${size}px "Hanken Grotesk"`;
      let line = "";
      for (const w of text.split(/\s+/)) {
        if (line && c.measureText(line + " " + w).width > 672) {
          put(line, size, weight);
          y += step;
          c.font = `${weight} ${size}px "Hanken Grotesk"`;
          line = w;
        } else line = line ? line + " " + w : w;
      }
      put(line, size, weight);
      y += step;
    };
    for (const raw of L) {
      if (!raw) {
        y += first ? 6 : 12 * z;
        continue;
      }
      if (first) {
        // Long contact lines shrink, then wrap, so nothing is cut off
        c.font = '600 30px "Hanken Grotesk"';
        const size = Math.max(26, Math.min(30, (30 * 672) / c.measureText(raw).width));
        wrap(raw, size, 600, size * 1.35);
        y += 22 - size * 1.35;
        if (paint) p.r(48, y, 672, 3);
        y += 20 + 18 * z;
        first = false;
        continue;
      }
      if (isHeading(raw)) {
        y += 10 * z;
        put(raw, 26 * z, 700);
        y += 36 * z;
        continue;
      }
      wrap(raw, 21 * z, 500, 29 * z);
    }
    return y;
  };
  let z = 1.5;
  while (z > 1 && flow(z) > CH - 30) z -= 0.04;
  flow(z, true);
}
/* paper, ink, accent */
const PLUM = "#4d103c",
  INKY = "#25061c",
  WHITE = "#fff3f1",
  CORAL = "#ff7f5c",
  MINT = "#8fe6c1",
  UNLIT = "#300825";
const PAPER = [
  [CORAL, INKY, WHITE],
  [WHITE, INKY, CORAL],
  [MINT, INKY, WHITE],
  [WHITE, INKY, MINT],
  [CORAL, INKY, MINT],
  [WHITE, INKY, CORAL],
];

/** A color as linear light, for use in the shaders */
const glsl = (hex: string) =>
  `vec3(${new T.Color(hex)
    .toArray()
    .map((v) => v.toFixed(5))
    .join(",")})`;

const N = 100,
  PTS: number[] = [];
{
  let c = 0;
  while (PTS.length < N) {
    const n = c % 6 === 5 ? 1 : 2 + Math.floor(rnd() * 4);
    for (let k = 0; k < n && PTS.length < N; k++) PTS.push(c % 6);
    c++;
  }
}

function build({ stage, levels, headline, sub, onLost }: SceneOptions): PagesScene {
  const events = new AbortController(),
    on = { signal: events.signal };
  const small = innerWidth <= 900;
  const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  if (!renderer.capabilities.isWebGL2) throw Error("WebGL2 missing");
  let dpr = Math.min(devicePixelRatio || 1, 1.5);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  stage.append(renderer.domElement);

  const D = 14,
    FOV = 35,
    sceneA = new T.Scene(),
    cam = new T.PerspectiveCamera(FOV, 1, 0.5, 80);
  const UNITS = 2 * D * Math.tan((FOV * Math.PI) / 360);

  /* studio: softboxes baked to an environment map */
  {
    const s = new T.Scene(),
      box = (x, y, z, w, h, i, c = "#fff") => {
        const m = new T.Mesh(
          new T.PlaneGeometry(w, h),
          new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 }),
        );
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        s.add(m);
      };
    s.background = new T.Color("#0b0b0d");
    sceneA.background = new T.Color(PLUM);
    box(-6, 7, 5, 7, 4, 7);
    box(8, 2, 3, 2, 8, 5, "#ffe9d6");
    box(0, -7, 2, 8, 2, 1.2, "#cfe0ff");
    box(0, 3, -9, 10, 2, 3);
    const g = new T.PMREMGenerator(renderer);
    sceneA.environment = g.fromScene(s, 0.03).texture;
    sceneA.environmentIntensity = 0.7;
    g.dispose();
  }
  const key = new T.DirectionalLight("#fffaf4", 3.7);
  key.position.set(-7, 11, 13);
  key.target.position.set(0, 0, -3);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 1, far: 46 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  const rim = new T.DirectionalLight("#dfe9ff", 0.9);
  rim.position.set(9, 3, -6);
  sceneA.add(key, key.target, rim);

  /* artwork atlas */
  const q = small ? 0.5 : 1,
    atlas = document.createElement("canvas");
  atlas.width = CW * 4 * q;
  atlas.height = CH * 2 * q;
  const ac = atlas.getContext("2d");
  ac.fillStyle = "#000";
  ac.fillRect(0, 0, atlas.width, atlas.height);
  const cell = (i, fn) => {
    ac.save();
    ac.scale(q, q);
    ac.translate((i % 4) * CW, Math.floor(i / 4) * CH);
    ac.beginPath();
    ac.rect(0, 0, CW, CH);
    ac.clip();
    fn(ac);
    ac.restore();
  };
  ART.forEach((f, i) => f && cell(i, (c) => f(pen(c))));
  cell(0, (c) => drawCv(c, RESUME));
  const tex = new T.CanvasTexture(atlas);
  tex.colorSpace = T.NoColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  /* sheets */
  const M = N + 1,
    W = 2,
    H = (W * CH) / CW,
    geo = new T.BoxGeometry(W, H, 0.014, 20, 20, 1);
  const attr = (name, n) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(M * n), n);
    geo.setAttribute(name, a);
    return a;
  };
  const aP = attr("iPaper", 3),
    aI = attr("iInk", 3),
    aA = attr("iAcc", 3),
    aC = attr("iCell", 2),
    aB = attr("iBend", 3);
  for (let i = 0; i < M; i++) {
    const k = i === N ? 5 : PTS[i],
      art = i === N ? 0 : 1 + ((i * 3 + Math.floor(i / 7)) % 7);
    [aP, aI, aA].forEach((a, j) => new T.Color(PAPER[k][j]).toArray(a.array, i * 3));
    aC.setXY(i, (art % 4) / 4, art < 4 ? 0.5 : 0);
  }
  const VHEAD = `attribute vec3 iBend;\n
    void bendIt(vec3 p,vec3 n,out vec3 P,out vec3 Q){ float c=cos(iBend.y),s=sin(iBend.y); mat2 R=mat2(c,-s,s,c); vec2 a=R*p.xy; float k=iBend.x+.00001,t=a.x*k;
      vec3 up=vec3(-sin(t),0.,cos(t)); vec3 o=vec3(sin(t)/k,a.y,(1.-cos(t))/k)+up*p.z; vec2 b=R*n.xy; vec3 m=vec3(cos(t),0.,sin(t))*b.x+vec3(0.,b.y,0.)+up*n.z;
      mat2 Ri=mat2(c,s,-s,c); P=vec3(Ri*o.xy,o.z); Q=vec3(Ri*m.xy,m.z);}\n`;
  const mat = new T.MeshStandardMaterial({ roughness: 0.74, metalness: 0 });
  const U = { uArt: { value: tex } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader =
      "attribute vec3 iPaper,iInk,iAcc;attribute vec2 iCell;varying vec3 vP,vI,vA;varying vec2 vU;varying float vF,vL;" +
      VHEAD +
      s.vertexShader
        .replace(
          "#include <beginnormal_vertex>",
          "vec3 bP,bN;bendIt(position,normal,bP,bN);vec3 objectNormal=bN;vP=iPaper;vI=iInk;vA=iAcc;vF=normal.z;vL=iBend.z;vU=iCell+vec2(vF<-.5?1.-uv.x:uv.x,uv.y)*vec2(.25,.5);",
        )
        .replace("#include <begin_vertex>", "vec3 transformed=bP;");
    s.fragmentShader =
      "uniform sampler2D uArt;varying vec3 vP,vI,vA;varying vec2 vU;varying float vF,vL;\n" +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `vec3 a=texture2D(uArt,vU).rgb; if(abs(vF)<.5)a=vec3(0.); a*=vF>.5?1.:.13;
        vec3 col=mix(vP,vA,a.g); col=mix(col,vec3(.93,.9,.85),a.b); col=mix(col,vI,a.r); if(abs(vF)<.5)col=mix(col,vec3(1.),.12);
        float g=dot(col,vec3(.3,.6,.1)); col=mix(${glsl(UNLIT)}+g*.02,col,vL); diffuseColor.rgb=col;`,
        )
        .replace(
          "#include <opaque_fragment>",
          `float thru=max(dot(-normal,directionalLights[0].direction),0.); outgoingLight+=diffuseColor.rgb*(thru*.5+.035);
        outgoingLight=mix(${glsl(PLUM)},outgoingLight,exp(-max(vViewPosition.z-15.,0.)*.062));
        #include <opaque_fragment>`,
        );
  };
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  depth.onBeforeCompile = (s) => {
    s.vertexShader =
      VHEAD +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "vec3 bP,bN;bendIt(position,vec3(0.,0.,1.),bP,bN);vec3 transformed=bP;",
      );
  };
  const mesh = new T.InstancedMesh(geo, mat, M);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sceneA.add(mesh);

  /* headline, laid exactly over the DOM h1; the lens pass sets it at z = 0 */
  const tc = document.createElement("canvas"),
    tt = new T.CanvasTexture(tc);
  tt.generateMipmaps = false;
  tt.minFilter = T.LinearFilter;
  tt.colorSpace = T.NoColorSpace;

  /* lens pass: depth of field, text safety, finish */
  const rt = new T.WebGLRenderTarget(4, 4, {
    type: T.HalfFloatType,
    samples: 4,
    depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType),
  });
  const lens = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    defines: { TAPS: small ? 20 : 60 },
    uniforms: {
      tT: { value: tt },
      tr: { value: new T.Vector4(0, 0, 1, 1) },
      ta: { value: 1 },
      tC: { value: rt.texture },
      tD: { value: rt.depthTexture },
      px: { value: new T.Vector2() },
      amt: { value: 1 },
      maxR: { value: 1 },
      rects: { value: [0, 1, 2].map(() => new T.Vector4()) },
      caps: { value: new T.Vector3(0.2, 0.125, 0.11) },
      on: { value: new T.Vector3() },
      vh: { value: 1 },
    },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform sampler2D tC,tD,tT;uniform vec4 tr;uniform float ta;uniform vec2 px;uniform float amt,maxR,vh;uniform vec4 rects[3];uniform vec3 caps,on;
      float Z(vec2 u){float d=texture2D(tD,u).x*2.-1.;return 2.*.5*80./(80.5-d*79.5);}
      float coc(float z){if(z>70.)return 0.;float a=z<14.?smoothstep(2.2,9.,14.-z)*1.:smoothstep(4.,26.,z-14.)*.36;return a*maxR*amt;}
      float box(vec2 p,vec4 r,float s){vec2 q=abs(p-r.xy)-r.zw;return 1.-smoothstep(0.,s,length(max(q,0.)));}
      const float LB=dot(${glsl(PLUM)},vec3(.2126,.7152,.0722)); vec3 cap(vec3 c,float m,float k){float l=dot(c,vec3(.2126,.7152,.0722));return mix(c,mix(${glsl(PLUM)},c,clamp((k-LB)/max(l-LB,.0001),0.,1.)),m);}
      void main(){ float z=Z(v),cz=coc(z); vec3 sum=texture2D(tC,v).rgb; float tot=1.,near=step(z,14.),ang=fract(52.98292*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*2.4;
        for(int i=1;i<=TAPS;i++){ float r=sqrt(float(i)/float(TAPS))*maxR; ang+=2.39996; vec2 u=v+vec2(cos(ang),sin(ang))*r/px; float sz=Z(u),sc=coc(sz); if(sz>z)sc=clamp(sc,0.,cz*2.); float m=smoothstep(r-1.,r+1.,sc); sum+=mix(sum/tot,min(texture2D(tC,u).rgb,vec3(4.)),m); near+=mix(near/tot,step(sz,14.),m); tot+=1.; }
        vec3 c=sum/tot; near/=tot; vec2 p=vec2(v.x*px.x,(1.-v.y)*px.y)/vh;
        c=cap(c,box(p,rects[0],130.)*on.x*(1.-near),caps.x); c=cap(c,box(p,rects[0],110.)*on.x*near,caps.x); c=cap(c,box(p,rects[1],110.)*on.y,caps.y); c=cap(c,box(p,rects[2],150.)*on.z,caps.z);
        c=mix(${glsl(PLUM)},c,smoothstep(0.,.2,v.y)); vec3 w=max(c-.75,0.); c=min(c,.75)+.25*w/(w+.25);
        c=mix(c*12.92,1.055*pow(max(c,0.0001),vec3(1./2.4))-.055,step(.0031308,c));
        vec2 tu=(p-tr.xy)/tr.zw; if(ta>0.&&tu.x>0.&&tu.x<1.&&tu.y>0.&&tu.y<1.) c=mix(c,vec3(1.,.953,.945),texture2D(tT,vec2(tu.x,1.-tu.y)).a*ta);
        c+=(fract(sin(dot(gl_FragCoord.xy,vec2(39.34,11.13)))*24634.6)-.5)/255.; gl_FragColor=vec4(c,1.);}`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), lens),
    sceneB = new T.Scene(),
    camB = new T.Camera();
  quad.frustumCulled = false;
  sceneB.add(quad);

  /* choreography */
  let w = 1,
    h = 1,
    aspect = 1,
    narrow = false,
    time = still ? 6 : 6,
    m = 0,
    target = 0,
    litTo = 100,
    litNow = 100,
    front = 0,
    last = 0,
    mx = 0,
    my = 0,
    cx = 0,
    cy = 0,
    centre = 1.2,
    side = 0,
    reach = 6.8;
  const V = () => new T.Vector3(),
    pos = V(),
    R = V(),
    Tn = V(),
    Nn = V(),
    Up = V(),
    X = V(),
    pp = V(),
    sc = V(),
    mt = new T.Matrix4(),
    qa = new T.Quaternion(),
    qb = new T.Quaternion(),
    qp = new T.Quaternion(),
    e = new T.Euler(),
    up = V();
  const jit = Array.from({ length: M }, () => [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5, rnd()]);
  const TAU = Math.PI * 2;
  function spiral(u, out) {
    // On wide screens the sheets leave on the left, away from the form
    const th = (narrow ? -1.1 : 2.1) + TAU * 2.15 * u,
      z = mix(-36, narrow ? 11 : 10, Math.pow(u, 0.86)),
      f = ss(0, 1, (z + 36) / 36);
    const rx = narrow ? mix(reach * 1.2, reach, f) : mix(reach * 0.82, reach, ss(0, 0.8, f)),
      ry = narrow ? mix(4.6, 3.9, f) : mix(4.2, 3.95, f);
    return out.set(side + Math.cos(th) * rx + mix(3.2, 0, f) * (narrow ? 0.3 : 1), Math.sin(th) * ry + mix(1.5, centre, f), z);
  }
  function place(dt) {
    const slot = (i) => ((i === N ? 37.5 : i) / N + time * 0.0065) % 1;
    const fit = clamp(aspect / 1.65, 0.5, 1); // smaller on tablets, so the stack stays clear of the text
    const pile = narrow
      ? { x: 0.3 + aspect * 0.12, y: -1.55, z: -1, s: clamp(aspect * 1.2, 0.5, 0.72), gap: 0.029 }
      : { x: -clamp(aspect * 2.1 - 0.4, 1, 3.7), y: 0.35, z: -1, s: 1.08 * fit, gap: 0.043 * fit };
    const mine = narrow
      ? { x: Math.min(aspect * 2.1, 1.7), y: -1.6, z: 2.6, s: clamp(aspect * 1.2, 0.5, 0.8) }
      : { x: -clamp(aspect * 0.86, 0.5, 1.6), y: -0.1, z: 2.4, s: 1.02 * fit };
    const gy = Math.sin(time * 0.25) * 0.05;
    qp.setFromEuler(e.set(0.4, -0.62 + gy, 0, "XYZ"));
    up.set(0, 1, 0).applyQuaternion(qp);
    for (let i = 0; i < M; i++) {
      const u = slot(i),
        j = jit[i];
      spiral(u, pos);
      spiral(u + 0.004, Tn)
        .sub(pos)
        .normalize();
      R.set(pos.x - side, pos.y - centre, 0).normalize();
      Nn.set(0, 0, 0.95).addScaledVector(R, -0.62).addScaledVector(Tn, 0.5).normalize();
      Up.copy(R);
      X.crossVectors(Up, Nn).normalize();
      Up.crossVectors(Nn, X);
      mt.makeBasis(X, Up, Nn);
      qa.setFromRotationMatrix(mt);
      const isMine = i === N,
        p = isMine ? easeIO(front) : easeIO(clamp((m * 1.9 - (i / N) * 0.95) / 0.95));
      const s0 = narrow ? 0.68 : 1;
      let s = s0,
        bend = 0.3 + 0.12 * Math.sin(u * 19 + time * 0.35),
        ba = 0.35 + 0.25 * Math.sin(u * 11),
        lit = 1;
      if (p > 0) {
        if (isMine) {
          pp.set(mine.x, mine.y + Math.sin(time * 0.6) * 0.05, mine.z);
          qb.setFromEuler(e.set(-0.05, -0.22 + cx * 0.1, 0.05, "XYZ"));
          s = mix(s0, mine.s, p);
          bend = mix(bend, 0.16, p);
          ba = mix(ba, 0.35, p);
        } else {
          pp.set(pile.x, pile.y, pile.z).addScaledVector(
            up,
            (i - (N - 1) / 2) * pile.gap * (narrow ? 0.94 : 1),
          );
          R.set(j[0] * 0.09, 0, j[1] * 0.09).applyQuaternion(qp);
          pp.add(R);
          qb.setFromEuler(e.set(-Math.PI / 2, 0, j[2] * 0.07, "XYZ")).premultiply(qp);
          s = mix(s0, pile.s, p);
          bend = mix(bend, 0.012, p);
          lit = clamp(litNow - i);
        }
        pos.lerp(pp, p);
        pos.z += Math.sin(p * Math.PI) * 1.6;
        qa.slerp(qb, p);
      }
      mt.compose(pos, qa, sc.setScalar(s));
      mesh.setMatrixAt(i, mt);
      aB.setXYZ(i, bend, ba, mix(1, lit, p));
    }
    mesh.instanceMatrix.needsUpdate = true;
    aB.needsUpdate = true;
  }
  /* the level names follow the left corner of their sheets, in one straight column */
  const corner = new T.Vector3(),
    spot = new T.Matrix4();
  function placeLevels() {
    const names = Array.from(levels.children) as HTMLElement[];
    const at = names.map((_, level) => {
      mesh.getMatrixAt(Math.min(N - 1, Math.round(middleOf(level))), spot);
      let x = Infinity,
        y = 0;
      for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        corner.set((a * W) / 2, (b * H) / 2, 0).applyMatrix4(spot).project(cam);
        if (corner.x < x) [x, y] = [corner.x, corner.y];
      }
      return { x: ((x + 1) / 2) * w, y: ((1 - y) / 2) * h };
    });
    const edge = Math.min(...at.map(({ x }) => x)) - (narrow ? 10 : 20);
    names.forEach((name, i) => (name.style.transform = `translate(${edge}px, ${at[i].y}px) translate(-100%, -50%)`));
  }
  function draw() {
    cam.position.set(cx * 0.55, -cy * 0.3, D);
    cam.lookAt(0, 0, -2);
    lens.uniforms.ta.value = 1 - ss(0, 0.22, m);
    lens.uniforms.on.value.set(1 - m, 1 - m, 1);
    lens.uniforms.amt.value = mix(1, 0.35, m);
    if (m > 0.5) placeLevels();
    renderer.setRenderTarget(rt);
    renderer.render(sceneA, cam);
    renderer.setRenderTarget(null);
    renderer.render(sceneB, camB);
  }
  let raf = 0,
    vis = true,
    slow = 0,
    frames = 0;
  function tick(now) {
    raf = 0;
    const raw = now - last,
      dt = clamp(raw / 1000, 0, 0.05);
    last = now;
    time += dt * (1 + Math.sin(clamp(m) * Math.PI) * 2);
    m = target > m ? Math.min(target, m + dt / 1.75) : Math.max(target, m - dt / 1.3);
    const ft = target ? clamp((m - 0.72) / 0.28) : 0;
    front += ft > front ? Math.min(ft - front, dt / 0.75) : Math.max(ft - front, -dt / 0.7);
    litNow += (litTo - litNow) * Math.min(1, dt * 14);
    cx += (mx - cx) * Math.min(1, dt * 2.5);
    cy += (my - cy) * Math.min(1, dt * 2.5);
    place(dt);
    draw();
    /* step quality down once on slow machines */
    if (++frames > 20 && frames < 90 && raw > 30 && raw < 400) slow++;
    if (frames === 90 && slow > 45) {
      dpr = 1;
      lens.defines.TAPS = 16;
      lens.needsUpdate = true;
      size();
    }
    if (vis && !document.hidden && !still) raf = requestAnimationFrame(tick);
  }
  let gone = false;
  const wake = () => {
    if (!raf && !gone) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  function setTitle(box) {
    const h1 = headline;
    if (!h1.offsetWidth) return;
    const r = h1.getBoundingClientRect(),
      pad = 64,
      k = dpr * 1.33,
      cs = getComputedStyle(h1);
    tc.width = Math.ceil((r.width + pad * 2) * k);
    tc.height = Math.ceil((r.height + pad * 2) * k);
    const c = tc.getContext("2d");
    c.scale(k, k);
    c.fillStyle = "#fff";
    c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const asc = c.measureText("H").fontBoundingBoxAscent;
    const range = document.createRange(),
      walk = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
    let n,
      x0 = 1e5,
      x1 = 0;
    while ((n = walk.nextNode()))
      for (let i = 0; i < n.length; i++) {
        if (!n.data[i].trim()) continue;
        range.setStart(n, i);
        range.setEnd(n, i + 1);
        const g = range.getBoundingClientRect();
        x0 = Math.min(x0, g.left);
        x1 = Math.max(x1, g.right);
        c.fillText(n.data[i], g.left - r.left + pad, g.top - r.top + pad + asc);
      }
    tt.dispose();
    tt.needsUpdate = true;
    const s = UNITS / h,
      top = r.top - box.top;
    lens.uniforms.tr.value.set(r.left - box.left - pad, top - pad, r.width + pad * 2, r.height + pad * 2);
    centre = (h / 2 - top - r.height / 2) * s * (narrow ? 0.8 : 0.75);
    side = ((x0 + x1) / 2 - box.left - w / 2) * s;
    reach = ((x1 - x0) / 2) * s + (narrow ? 1 : 2.25);
    const U = lens.uniforms.rects.value;
    U[0].set((x0 + x1) / 2 - box.left, top + r.height / 2, (x1 - x0) / 2, r.height / 2);
    const b = sub.getBoundingClientRect();
    U[1].set(b.left - box.left + b.width / 2, b.top - box.top + b.height / 2, b.width / 2 - 20, b.height / 2);
  }
  function size() {
    const box = stage.getBoundingClientRect();
    w = box.width;
    h = box.height;
    aspect = w / h;
    narrow = w <= 900;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    rt.setSize(Math.round(w * dpr), Math.round(h * dpr));
    lens.uniforms.px.value.set(w * dpr, h * dpr);
    lens.uniforms.vh.value = dpr;
    lens.uniforms.maxR.value = (narrow ? 9 : 17) * dpr;
    cam.aspect = aspect;
    cam.updateProjectionMatrix();
    setTitle(box);
    lens.uniforms.rects.value[2].set(w / 2, 20, w / 2, 30); // behind the logo and menu
  }
  size();
  const ro = new ResizeObserver(() => {
    size();
    wake();
  });
  ro.observe(stage);
  const io = new IntersectionObserver(([x]) => {
    vis = x.isIntersecting;
    if (vis) wake();
  });
  io.observe(stage);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (!document.hidden) wake();
    },
    on,
  );
  if (!still && matchMedia("(pointer:fine)").matches)
    addEventListener(
      "pointermove",
      (ev) => {
        mx = (ev.clientX / innerWidth) * 2 - 1;
        my = (ev.clientY / innerHeight) * 2 - 1;
      },
      { passive: true, ...on },
    );
  renderer.domElement.addEventListener("webglcontextlost", onLost, on);
  wake();
  return {
    mode(v, instant) {
      target = v === "input" ? 0 : 1;
      if (instant) {
        m = target;
        front = target;
        litNow = litTo;
      }
      if (v === "input") setTitle(stage.getBoundingClientRect());
      wake();
    },
    lit(v) {
      litTo = v;
      if (still) litNow = v;
      wake();
    },
    resume(t) {
      cell(0, (c) => drawCv(c, t));
      tex.needsUpdate = true;
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(raf);
      events.abort();
      ro.disconnect();
      io.disconnect();
      geo.dispose();
      mat.dispose();
      depth.dispose();
      lens.dispose();
      tex.dispose();
      tt.dispose();
      rt.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

/* still picture when WebGL is not available */
function flat(stage: HTMLElement, levels: HTMLElement): PagesScene {
  const c = document.createElement("canvas");
  stage.replaceChildren(c);
  const g = c.getContext("2d");
  let view = "input",
    lit = 100;
  function draw() {
    const w = (c.width = stage.clientWidth),
      h = (c.height = stage.clientHeight);
    g.fillStyle = PLUM;
    g.fillRect(0, 0, w, h);
    if (view === "input")
      for (let i = 0; i < N; i++) {
        const u = i / N,
          th = -1.1 + u * 13.5,
          r = 0.16 + u * u * 0.62,
          s = w * (0.03 + u * u * 0.13);
        if (Math.hypot((Math.cos(th) * r) / 0.46, (Math.sin(th) * r) / 0.4) < 0.8) continue; // room for the text
        g.globalAlpha = 0.15 + u * 0.8;
        g.save();
        g.translate(w / 2 + Math.cos(th) * r * w, h * 0.36 + Math.sin(th) * r * h);
        g.rotate(0.4 * Math.sin(th));
        g.fillStyle = PAPER[PTS[i]][0];
        g.fillRect(-s / 2, -s * 0.7, s, s * 1.41);
        g.fillStyle = PAPER[PTS[i]][1];
        g.fillRect(-s * 0.4, -s * 0.58, s * 0.6, s * 0.1);
        for (let k = 0; k < 7; k++)
          g.fillRect(-s * 0.4, -s * 0.36 + k * s * 0.13, s * (0.8 - (k % 3) * 0.14), s * 0.03);
        g.restore();
      }
    else {
      const n = w <= 900;
      Array.from(levels.children).forEach((name, level) => {
        const x = (n ? w * 0.36 : w * 0.18) - 12,
          y = (n ? h * 0.92 : h * 0.8) - middleOf(level) * (n ? h * 0.0042 : h * 0.0062);
        (name as HTMLElement).style.transform = `translate(${x}px, ${y}px) translate(-100%, -50%)`;
      });
      for (let i = 0; i < N; i++) {
        const pw = n ? w * 0.56 : w * 0.3,
          y = (n ? h * 0.92 : h * 0.8) - i * (n ? h * 0.0042 : h * 0.0062);
        g.globalAlpha = 1;
        const paper = PAPER[PTS[i]][0];
        g.fillStyle = i < lit ? paper : UNLIT;
        g.fillRect((n ? w * 0.36 : w * 0.18) + jitter(i), y, pw, n ? 2 : 4);
      }
    }
    // The pages are dimmed so the text over them stays readable
    if (view === "input") {
      g.globalAlpha = w <= 900 ? 0.78 : 0.68;
      g.fillStyle = PLUM;
      g.fillRect(0, 0, w, h);
    }
    g.globalAlpha = 1;
    // Keeps the logo readable
    const top = g.createLinearGradient(0, 64, 0, 120);
    top.addColorStop(0, PLUM);
    top.addColorStop(1, PLUM + "00");
    g.fillStyle = top;
    g.fillRect(0, 0, w, 120);
  }
  const jitter = (i) => Math.sin(i * 7.3) * 4;
  addEventListener("resize", draw);
  draw();
  return {
    mode(v) {
      view = v;
      draw();
    },
    lit(v) {
      lit = Math.round(v);
      draw();
    },
    resume() {},
    dispose() {
      removeEventListener("resize", draw);
      c.remove();
    },
  };
}

const FONTS = [
  '800 80px "Archivo"',
  '400 20px "Hanken Grotesk"',
  '500 20px "Hanken Grotesk"',
  '600 20px "Hanken Grotesk"',
];

/** Builds the 3D scene, or a still picture when WebGL is not available */
export async function createScene(options: SceneOptions): Promise<{ scene: PagesScene; is3d: boolean }> {
  await Promise.all(FONTS.map((font) => document.fonts.load(font))).catch(() => undefined);
  try {
    return { scene: build(options), is3d: true };
  } catch (error) {
    console.warn("3D scene unavailable:", error);
    return createStill(options.stage, options.levels);
  }
}

export function createStill(stage: HTMLElement, levels: HTMLElement): { scene: PagesScene; is3d: boolean } {
  return { scene: flat(stage, levels), is3d: false };
}
