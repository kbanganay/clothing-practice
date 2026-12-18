import { ExtrudeGeometry, Mesh, PerspectiveCamera, Scene, ShaderMaterial, WebGLRenderer } from "three"
import { SVGLoader } from "three/addons/loaders/SVGLoader.js"

// Reflect a virtual studio with a dark horizon, overhead softboxes and strip lights.
const fragmentShader = `
varying vec3 vNormalView, vEye, vLocal;
void main() {
  vec3 n = normalize(vNormalView);
  vec3 eye = normalize(vEye);
  vec2 p = vLocal.xy / 580.;
  // Slight crown on the polished face bends highlights across the lettering.
  n.xy += vec2(p.x * .11, p.y * .64 + .035 * sin(p.x * 5.)) * abs(n.z);
  n = normalize(n);
  vec3 r = reflect(-eye, n);
  float y = r.y + .08*r.x + .045*sin(5.*r.x);
  float light = .022 + .34*smoothstep(.025,.07,y);
  light += .73*exp(-abs(y-.21)*10.) + .73*exp(-abs(y+.29)*9.);
  light += .78*exp(-abs(y+.105)*52.);
  light += .55*pow(abs(r.x),12.);
  light += .85*smoothstep(.95,.997,cos(11.*r.x + 3.*r.y + r.z));
  float rim = pow(1.-clamp(dot(n,eye),0.,1.),3.);
  vec3 silver = mix(vec3(.88,.94,1.),vec3(1.),min(light,1.));
  gl_FragColor = vec4(light*silver + .55*rim,1.);
  #include <colorspace_fragment>
}`

export function createChrome(canvas: HTMLCanvasElement, svg: string) {
  const shapes = new SVGLoader().parse(svg).paths.flatMap(path => path.toShapes())
  const geometry = new ExtrudeGeometry(shapes, {
    depth: 92, bevelThickness: 7, bevelSize: 4, bevelSegments: 4, curveSegments: 16,
  })
  geometry.center()
  const material = new ShaderMaterial({
    vertexShader: `
      varying vec3 vNormalView, vEye, vLocal;
      void main() {
        vec4 pos = modelViewMatrix * vec4(position,1.);
        vLocal = position;
        vEye = -pos.xyz;
        vNormalView = normalMatrix * normal;
        gl_Position = projectionMatrix * pos;
      }`,
    fragmentShader,
  })
  const mesh = new Mesh(geometry, material)
  mesh.scale.y = -1
  const scene = new Scene()
  scene.add(mesh)
  const camera = new PerspectiveCamera(25, 1, 10, 10000)
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w * 2, h * 2, false)
    camera.aspect = w / h
    camera.position.z = Math.max(510, 1200 / camera.aspect) / (2 * Math.tan(Math.PI * 25 / 360))
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  return {
    render(turn: number, tilt: number) {
      mesh.rotation.set(-tilt * Math.PI / 180, turn * Math.PI / 180, 0)
      renderer.render(scene, camera)
    },
    dispose() {
      observer.disconnect()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
    },
  }
}
