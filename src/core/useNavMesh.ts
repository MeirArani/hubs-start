import { useThree } from '@react-three/fiber';
import {
  generateSoloNavMesh,
  generateTiledNavMesh,
  type SoloNavMeshInput,
  type SoloNavMeshOptions,
  type SoloNavMeshResult,
  type TiledNavMeshOptions,
  type TiledNavMeshResult,
} from 'navcat/blocks';
import {
  createNavMeshHelper,
  getPositionsAndIndices,
  type DebugObject,
  createHeightfieldHelper,
} from 'navcat/three';
import { useEffect, useState } from 'react';
import { Mesh, type Object3D } from 'three';

export function useNavMesh() {
  const { scene } = useThree();
  const [navMesh, setNavMesh] = useState<{
    navMesh: TiledNavMeshResult;
    helper: DebugObject;
  }>();
  useEffect(() => {
    if (!scene) return;

    const meshes: Mesh[] = [];

    scene.traverse((obj) => {
      if (obj instanceof Mesh) meshes.push(obj);
    });

    const [positions, indices] = getPositionsAndIndices(meshes);

    const input: SoloNavMeshInput = {
      positions,
      indices,
    };

    // generation options
    const cellSize = 0.45;
    const cellHeight = 0.2;
    const tileSizeVoxels = 32;
    const tileSizeWorld = tileSizeVoxels * cellSize;

    const walkableRadiusWorld = 0.3;
    const walkableRadiusVoxels = Math.ceil(walkableRadiusWorld / cellSize);
    const walkableClimbWorld = 0.4;
    const walkableClimbVoxels = Math.ceil(walkableClimbWorld / cellHeight);
    const walkableHeightWorld = 2;
    const walkableHeightVoxels = Math.ceil(walkableHeightWorld / cellHeight);
    const walkableSlopeAngleDegrees = 50;

    const borderSize = 4;
    const minRegionArea = 8;
    const mergeRegionArea = 20;

    const maxSimplificationError = 1.3;
    const maxEdgeLength = 12;

    const maxVerticesPerPoly = 5;

    const detailSampleDistanceVoxels = 6;
    const detailSampleDistance =
      detailSampleDistanceVoxels < 0.9
        ? 0
        : cellSize * detailSampleDistanceVoxels;

    const detailSampleMaxErrorVoxels = 1;
    const detailSampleMaxError = cellHeight * detailSampleMaxErrorVoxels;

    const options: TiledNavMeshOptions = {
      tileSizeVoxels,
      tileSizeWorld,
      cellSize,
      cellHeight,
      walkableRadiusWorld,
      walkableRadiusVoxels,
      walkableClimbWorld,
      walkableClimbVoxels,
      walkableHeightWorld,
      walkableHeightVoxels,
      walkableSlopeAngleDegrees,
      borderSize,
      minRegionArea,
      mergeRegionArea,
      maxSimplificationError,
      maxEdgeLength,
      maxVerticesPerPoly,
      detailSampleDistance,
      detailSampleMaxError,
    };

    // generate a navmesh
    const result = generateTiledNavMesh(input, options);
    const helper = createNavMeshHelper(result.navMesh);
    // result.intermediates.heightfield.forEach((heightfield) => {
    //   const hfHelper = createHeightfieldHelper(heightfield);
    //   helper.object.add(hfHelper.object);
    // });
    setNavMesh({
      navMesh: result,
      helper,
    });
  }, [scene]);
  return [navMesh?.navMesh, navMesh?.helper] as const;
}
