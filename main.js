import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera( 75, window.innerWidth / window.innerHeight, 0.1, 1000 );

const renderer = new THREE.WebGLRenderer();
renderer.setSize( window.innerWidth, window.innerHeight );
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.setAnimationLoop( animate );
document.body.appendChild( renderer.domElement );

const environment = new RoomEnvironment();
const pmremGenerator = new THREE.PMREMGenerator( renderer );
scene.environment = pmremGenerator.fromScene( environment, 0.04 ).texture;
environment.dispose();
pmremGenerator.dispose();

const geometry = new THREE.BoxGeometry( 1, 1, 1 );
const material = new THREE.MeshBasicMaterial( { color: 0x00ff00 } );
const cube = new THREE.Mesh( geometry, material );
scene.add( cube );

camera.position.z = 5;

let model;
let modelRadius = 0;

const modelPivot = new THREE.Group();
modelPivot.rotation.z = THREE.MathUtils.degToRad( 23.5 );
scene.add( modelPivot );

function positionModelBottomRight() {
  if ( !model ) return;

  const vFov = THREE.MathUtils.degToRad( camera.fov );
  const visibleHeight = 2 * Math.tan( vFov / 2 ) * camera.position.z;
  const visibleWidth = visibleHeight * camera.aspect;
  const margin = modelRadius * 1.1;

  modelPivot.position.set(
    Math.max( 0, visibleWidth / 2 - margin ),
    Math.min( 0, -visibleHeight / 2 + margin ),
    0
  );
}

const loader = new GLTFLoader();
loader.load(
  'assets/atom.gltf',
  function ( gltf ) {
    model = gltf.scene;
    modelRadius = new THREE.Box3().setFromObject( model ).getBoundingSphere( new THREE.Sphere() ).radius;
    modelPivot.add( model );
    positionModelBottomRight();
  },
  undefined,
  function ( error ) {
    console.error( error );
  }
);

window.addEventListener( 'resize', function () {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize( window.innerWidth, window.innerHeight );
  positionModelBottomRight();
} );

function animate( time ) {

  cube.rotation.x = time / 2000;
  cube.rotation.y = time / 1000;

  if ( model ) {
    model.rotation.y = time / 1000;
  }

  renderer.render( scene, camera );

}