import {
  generateSoloNavMesh,
  type SoloNavMeshInput,
  type SoloNavMeshOptions,
  type SoloNavMeshResult,
} from 'navcat/blocks';
import {
  createNavMeshHelper,
  getPositionsAndIndices,
  type DebugObject,
} from 'navcat/three';
import { useEffect, useState } from 'react';
import { Mesh, type Object3D } from 'three';

export function useNavMesh(scene: Object3D | null) {
  const [navMesh, setNavMesh] = useState<{
    navMesh: SoloNavMeshResult;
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
    const cellHeight = 0.8;

    const walkableRadiusWorld = 0.3;
    const walkableRadiusVoxels = Math.ceil(walkableRadiusWorld / cellSize);
    const walkableClimbWorld = 0.4;
    const walkableClimbVoxels = Math.ceil(walkableClimbWorld / cellHeight);
    const walkableHeightWorld = 2;
    const walkableHeightVoxels = Math.ceil(walkableHeightWorld / cellHeight);
    const walkableSlopeAngleDegrees = 45;

    const borderSize = 0;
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

    const options: SoloNavMeshOptions = {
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
    const result = generateSoloNavMesh(input, options);
    const helper = createNavMeshHelper(result.navMesh);
    setNavMesh({
      navMesh: result,
      helper,
    });
  }, [scene]);
  return [navMesh?.navMesh, navMesh?.helper] as const;
}
