import type { Client, CloseCode, StepContext } from 'colyseus';
import { Room } from 'colyseus';
import {
  ChatMessage,
  HubRoomState,
  Player,
  PlayerMetadata,
} from './schema/HubRoomState.js';
import { AvatarInput } from '../AvatarInput.js';
import { applyInput } from '../shared/sim.js';
import Rapier, { ColliderDesc } from '@dimforge/rapier3d-compat';
import { DEG2RAD } from 'three/src/math/MathUtils.js';
import { Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { DRACOLoader, GLTFLoader } from 'node-three-gltf';
import { mergeVertices } from 'three-stdlib';
import { db } from '../db.js';

interface HubMetadata {
  roomId: string;
}

interface HubClient extends Client {
  messages: {};
}

export const TickRate = 30;
export const PlayerRadius = 0.5;
export const PlayerHeight = 1;
export const CharacterShapeOffset = 0.5;
export const MaxStepHeight = 0.5;
export const MinStepWidth = 0.2;
export const MaxSlopeClimb = 45;
export const MinSlopeSlide = 15;
export const IncludeDynamic = true;
export const SnapToGroundDist = 0.5;
export const ApplyDynamicImpulse = true;

const loader = new GLTFLoader();
const dracoLoader = new DRACOLoader();
loader.setDRACOLoader(dracoLoader);

export class HubsRoom extends Room<{
  state: HubRoomState;
  metadata: HubMetadata;
  client: HubClient;
  input: AvatarInput;
}> {
  maxClients = 4;
  state = new HubRoomState();
  private world!: Rapier.World;
  private bodies: Map<string, Rapier.RigidBody> = new Map();
  private colliders: Map<string, Rapier.Collider> = new Map();
  private sceneColliders: Array<Rapier.Collider> = [];
  private sceneRigidBodies: Array<Rapier.RigidBody> = [];
  private controllers: Map<string, Rapier.KinematicCharacterController> =
    new Map();

  inputs = this.defineInput(AvatarInput, {
    bufferMaxSize: 64,
    sanitize: {
      angle: [0, Math.PI * 2],
      forward: [false, true],
    },
  });

  rewind = this.allowRewindState({ maxRewindMs: 500 });

  messages = {
    setDisplayName: (client: any, data: any) => {
      console.log('SetDisplayName called', data.displayName);
      const playerMetadata = this.state.playerMetadata.get(client.sessionId);
      if (!playerMetadata) return;
      playerMetadata.displayName = data.displayName;
      playerMetadata.pronouns = data.pronouns;
      db.drizzle
        .insert(db.tables.users)
        .values({ displayName: data.displayName, pronouns: data.pronouns });
    },
    sendChatMessage: (client: any, data: { body: string }) => {
      console.log(`User ${client.sessionId} sent message ${data.body}!`);
      const playerMetadata = this.state.playerMetadata.get(client.sessionId);
      if (!playerMetadata) {
        console.log(
          `Could not add chat message, client ${client.sessionId} not found!`,
        );
        return;
      }

      this.state.chatLog.push(
        new ChatMessage({
          sessionId: client.sessionId,
          body: data.body,
          timestamp: Date.now(),
          displayName: playerMetadata.displayName,
        }),
      );

      this.state.chatLog.forEach((msg) => {
        console.log(`${msg.displayName}: ${msg.body} [${msg.timestamp}]`);
      });
    },
    setSpectate: (client: any, data: { spectating: boolean }) => {
      console.log(`Client ${client.sessionId} requested Spectate Mode`);
      const playerMetadata = this.state.playerMetadata.get(client.sessionId);
      if (!playerMetadata) return;
      playerMetadata.spectating = data.spectating;
    },
  };

  async onCreate(options: { roomId: string }) {
    console.log(`Trying to create room ${options.roomId}`);
    this.roomId = options.roomId || 'forgotten_room';

    await this.setMatchmaking({
      metadata: { roomId: this.roomId },
      private: false,
    });

    await Rapier.init();
    this.world = new Rapier.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = 1 / TickRate;
    this.rewind.attachAll(this.state.players, {
      fields: ['x', 'y', 'z', 'vx', 'vy', 'vz', 'heading'],
    });
    this.setFixedTimestep((ctx) => this.step(ctx), TickRate);
    void this.loadScene('http://localhost:3000/ChaoSkyless.glb');
  }

  async loadScene(src: string) {
    const mat = new Matrix4();
    const pos = new Vector3();
    const rot = new Quaternion();
    const scale = new Vector3();
    const worldScale = new Vector3();

    // Load model, prepare scene root
    const gltf = await loader.loadAsync(src);
    const root = gltf.scene.children[0] as Mesh;
    const invertedParentMatrixWorld = root.matrixWorld.clone().invert();
    root.getWorldScale(worldScale);

    // Create scene rigidBody
    const rb = this.world.createRigidBody(Rapier.RigidBodyDesc.fixed());
    this.sceneRigidBodies.push(rb);

    // Traverse and add Child meshes as Trimesh colliders
    root.traverseVisible((obj) => {
      if (!(obj instanceof Mesh)) return;

      // const worldScale = obj.getWorldScale(scale);
      obj.updateMatrixWorld(true);
      mat
        .copy(obj.matrixWorld)
        .premultiply(invertedParentMatrixWorld)
        .decompose(pos, rot, scale);

      const clonedGeo = obj.geometry.index
        ? obj.geometry.clone()
        : mergeVertices(obj.geometry);

      const verts = clonedGeo.attributes.position.array as Float32Array;
      const index = clonedGeo.index?.array as Uint32Array;

      // scale verts
      for (let i = 0; i < verts.length / 3; i++) {
        verts[i * 3] *= scale.x;
        verts[i * 3 + 1] *= scale.y;
        verts[i * 3 + 2] *= scale.z;
      }

      const desc = ColliderDesc['trimesh'](verts, index);
      desc.setCollisionGroups(0x0000ffff);
      const collider = this.world.createCollider(desc, rb);

      // set starting info
      collider.setTranslationWrtParent({
        x: pos.x * worldScale.x,
        y: pos.y * worldScale.y,
        z: pos.z * worldScale.z,
      });
      collider.setRotationWrtParent({ w: rot.w, x: rot.x, y: rot.y, z: rot.z });
      collider.setTranslationWrtParent({ x: 0, y: -10, z: 0 });
      this.sceneColliders.push(collider);
    });
  }

  // CHECK: POSITION VALUES ARE DEAD WRONG!
  step(ctx: StepContext) {
    for (const [sid, _player] of this.state.players) {
      const rb = this.bodies.get(sid);
      const kc = this.controllers.get(sid);
      const cmd = this.inputs.get(sid).next();
      const avatarPose = this.state.players.get(sid);
      if (cmd && kc && avatarPose && rb)
        applyInput(avatarPose, rb, kc, cmd, ctx.dt);
    }
    this.world.step();

    for (const [sid, player] of this.state.players) {
      const kc = this.controllers.get(sid);
      if (!kc) return;
      player.grounded = kc.computedGrounded();
      if (player.grounded && player.vy < 0) {
        player.vy = -0.001;
        player.jumping = false;
      }
    }
  }

  // @ts-ignore should we remove options?
  // oxlint-disable-next-line no-unused-vars
  onJoin(client: Client, options: any) {
    /**
     * Called when a client joins the room.
     */
    console.log(client.sessionId, 'joined!');
    this.state.players.set(client.sessionId, new Player());
    this.state.playerIds.push(client.sessionId);
    this.state.playerMetadata.set(client.sessionId, new PlayerMetadata());

    const rb = this.createPlayer(client.sessionId);
    this.bodies.set(client.sessionId, rb);
    const controller = this.createController();
    this.controllers.set(client.sessionId, controller);
  }

  createController() {
    const controller =
      this.world.createCharacterController(CharacterShapeOffset);
    controller.enableAutostep(MaxStepHeight, MinStepWidth, IncludeDynamic);
    controller.enableSnapToGround(SnapToGroundDist);
    controller.setApplyImpulsesToDynamicBodies(ApplyDynamicImpulse);
    controller.setSlideEnabled(true);
    controller.setMaxSlopeClimbAngle(DEG2RAD * MaxSlopeClimb);
    controller.setMinSlopeSlideAngle(DEG2RAD * MinSlopeSlide);
    return controller;
  }

  createPlayer(sid: string) {
    const bodyDesc = Rapier.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(0, 0, 0)
      .enabledRotations(false, false, false);

    const rb = this.world.createRigidBody(bodyDesc);
    const colliderDesc = Rapier.ColliderDesc.capsule(
      PlayerHeight,
      PlayerRadius,
    );

    colliderDesc.setCollisionGroups(0x00010000);

    const collider = this.world.createCollider(colliderDesc, rb);
    this.colliders.set(sid, collider);
    return rb;
  }

  onLeave(client: Client, code: CloseCode) {
    /**
     * Called when a client leaves the room.
     */
    console.log(client.sessionId, 'left!', code);

    const collider = this.colliders.get(client.sessionId);

    if (collider) {
      this.world.removeCollider(collider, false);
      this.colliders.delete(client.sessionId);
    }

    const controller = this.controllers.get(client.sessionId);
    if (controller) {
      this.world.removeCharacterController(controller);
      this.controllers.delete(client.sessionId);
    }
    this.state.players.delete(client.sessionId);

    const rb = this.bodies.get(client.sessionId);
    if (rb) {
      this.world.removeRigidBody(rb);
      this.bodies.delete(client.sessionId);
    }

    const index = this.state.playerIds.indexOf(client.sessionId);
    if (index > -1) this.state.playerIds.splice(index, 1);
  }

  onDispose() {
    /**
     * Called when the room is disposed.
     */
    console.log('room', this.roomId, 'disposing...');
    this.sceneColliders.forEach((collider) => {
      this.world.removeCollider(collider, false);
    });
    this.sceneColliders.length = 0;
  }
}
