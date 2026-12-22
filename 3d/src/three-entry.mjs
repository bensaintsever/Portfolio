// Point d'entrée du sous-ensemble de Three.js servi par le site.
// Le site reste sans build : seul ce fichier est compilé, une fois, puis versionné
// dans 3d/three.min.js. Pour le régénérer (depuis un dossier temporaire) :
//   npm i three@0.188.0 esbuild
//   npx esbuild <repo>/3d/src/three-entry.mjs --bundle --minify --format=esm \
//     --legal-comments=inline --outfile=<repo>/3d/three.min.js
export {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, LineLoop, LineSegments, TextureLoader, Sprite,
  BufferGeometry, BufferAttribute, Float32BufferAttribute,
  BoxGeometry, CylinderGeometry, ExtrudeGeometry, PlaneGeometry, LatheGeometry,
  SphereGeometry, TorusGeometry, Shape, Quaternion,
  MeshBasicMaterial, MeshStandardMaterial, ShaderMaterial, LineBasicMaterial, SpriteMaterial,
  DirectionalLight, HemisphereLight, SpotLight, PMREMGenerator,
  CanvasTexture, Color, Vector2, Vector3, Vector4, Matrix4, Object3D, Fog,
  NeutralToneMapping, SRGBColorSpace, PCFSoftShadowMap, PCFShadowMap, VSMShadowMap,
  AdditiveBlending, DoubleSide, BackSide, RepeatWrapping, LinearMipmapLinearFilter
} from 'three';
