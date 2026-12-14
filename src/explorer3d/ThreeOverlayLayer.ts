import {
  MercatorCoordinate,
  type CustomLayerInterface,
  type CustomRenderMethodInput,
  type Map as MapLibreMap,
} from 'maplibre-gl';
import * as THREE from 'three';
import type { SeasonMode, Suburb3DBundle } from './flybyTypes';
import {
  getBuildingEaveHeight,
  getSeason3DPalette,
  getStockholmRoofColor,
} from './flybyUtils';

interface DomeMeta {
  mesh: THREE.Mesh;
  lng: number;
  lat: number;
  eaveHeight: number;
}

interface RoofVertexSpan {
  startVertex: number;
  vertexCount: number;
  lng: number;
  lat: number;
  lastElev: number;
  buildingIndex: number;
}

export class ThreeOverlayLayer implements CustomLayerInterface {
  id = 'three-3d-overlay';
  type = 'custom' as const;
  renderingMode = '3d' as const;

  private map: MapLibreMap | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.Camera();
  private roofGroup = new THREE.Group();
  private treeGroup = new THREE.Group();
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;

  private originMercator: MercatorCoordinate;
  private meterScale: number;
  private bundle: Suburb3DBundle;
  private season: SeasonMode;

  private treeTrunks: THREE.InstancedMesh | null = null;
  private treeCrownsLower: THREE.InstancedMesh | null = null;
  private treeCrownsUpper: THREE.InstancedMesh | null = null;
  private treeCrownsSide: THREE.InstancedMesh | null = null;
  private treeCrownMaterials: THREE.MeshStandardMaterial[] = [];

  private mergedRoofGeom: THREE.BufferGeometry | null = null;
  private roofSpans: RoofVertexSpan[] = [];
  private domeMeshes: DomeMeta[] = [];
  private disposableGeoms: THREE.BufferGeometry[] = [];
  private disposableMats: THREE.Material[] = [];
  private treeMeta: Array<{ lng: number; lat: number; scale: number; rot: number }> = [];
  private terrainSynced = false;

  constructor(bundle: Suburb3DBundle, initialSeason: SeasonMode) {
    this.bundle = bundle;
    this.season = initialSeason;

    this.originMercator = MercatorCoordinate.fromLngLat(
      [bundle.center[0], bundle.center[1]],
      0
    );
    this.meterScale = this.originMercator.meterInMercatorCoordinateUnits();

    const palette = getSeason3DPalette(initialSeason);
    this.hemiLight = new THREE.HemisphereLight(0xfffdf8, 0x3b4451, 0.95);
    this.sunLight = new THREE.DirectionalLight(palette.sunColor, palette.sunIntensity);
    this.sunLight.position.set(180, -140, 260);
    this.scene.add(this.hemiLight);
    this.scene.add(this.sunLight);
    this.scene.add(this.roofGroup);
    this.scene.add(this.treeGroup);

    this.buildExactFitRoofs();
    this.buildInstancedTrees();
  }

  private toLocalMeters(lng: number, lat: number, altitudeMeters = 0): [number, number, number] {
    const mc = MercatorCoordinate.fromLngLat([lng, lat], altitudeMeters);
    return [
      (mc.x - this.originMercator.x) / this.meterScale,
      (this.originMercator.y - mc.y) / this.meterScale,
      mc.z / this.meterScale,
    ];
  }

  private buildExactFitRoofs() {
    const positions: number[] = [];
    const colors: number[] = [];

    const domeGeom = new THREE.SphereGeometry(1, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    domeGeom.rotateX(Math.PI / 2);
    this.disposableGeoms.push(domeGeom);

    const maxRoofs = 1100;
    let built = 0;

    for (let bIdx = 0; bIdx < this.bundle.buildings.length; bIdx++) {
      if (built >= maxRoofs) break;
      const b = this.bundle.buildings[bIdx];
      const shape = b.rs;
      if (!shape || shape === 'flat' || shape === 'skillion' || b.h < 6 || b.c.length < 4) {
        continue;
      }

      const ringCount = b.c.length - 1;
      if (ringCount < 3) continue;

      let sumLng = 0;
      let sumLat = 0;
      const localPts: Array<[number, number]> = [];
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      for (let i = 0; i < ringCount; i++) {
        const [lng, lat] = b.c[i];
        sumLng += lng;
        sumLat += lat;
        const [lx, ly] = this.toLocalMeters(lng, lat, 0);
        localPts.push([lx, ly]);
        if (lx < minX) minX = lx;
        if (lx > maxX) maxX = lx;
        if (ly < minY) minY = ly;
        if (ly > maxY) maxY = ly;
      }

      const cLng = sumLng / ringCount;
      const cLat = sumLat / ringCount;
      const [cx, cy] = this.toLocalMeters(cLng, cLat, 0);
      const eaveH = getBuildingEaveHeight(b);
      const roofH = Math.max(1.6, b.h - eaveH);
      const roofColor = new THREE.Color(getStockholmRoofColor(b, this.season));

      if (shape === 'dome') {
        const radius = Math.max(3, Math.min(26, Math.min(maxX - minX, maxY - minY) * 0.44));
        const mat = new THREE.MeshStandardMaterial({
          color: roofColor,
          roughness: 0.65,
          metalness: 0.28,
        });
        this.disposableMats.push(mat);
        const mesh = new THREE.Mesh(domeGeom, mat);
        mesh.position.set(cx, cy, eaveH);
        mesh.scale.set(radius, radius, roofH);
        this.roofGroup.add(mesh);
        this.domeMeshes.push({ mesh, lng: cLng, lat: cLat, eaveHeight: eaveH });
        built++;
        continue;
      }

      // Exact-fit hipped/gabled roof mesh directly from the polygon footprint
      const insetRatio = shape === 'pyramidal' ? 0.96 : 0.68;
      const topPts = localPts.map(([px, py]) => [
        px + (cx - px) * insetRatio,
        py + (cy - py) * insetRatio,
      ]);

      const startVertex = positions.length / 3;
      const pushTri = (
        ax: number,
        ay: number,
        az: number,
        bx: number,
        by: number,
        bz: number,
        cx3: number,
        cy3: number,
        cz3: number,
        shade: number
      ) => {
        positions.push(ax, ay, az, bx, by, bz, cx3, cy3, cz3);
        const r = Math.min(1, roofColor.r * shade);
        const g = Math.min(1, roofColor.g * shade);
        const bl = Math.min(1, roofColor.b * shade);
        colors.push(r, g, bl, r, g, bl, r, g, bl);
      };

      const ridgeZ = eaveH + roofH;
      for (let i = 0; i < ringCount; i++) {
        const next = (i + 1) % ringCount;
        const [x0, y0] = localPts[i];
        const [x1, y1] = localPts[next];
        const [tx0, ty0] = topPts[i];
        const [tx1, ty1] = topPts[next];

        // Directional roof slope shading based on edge normal
        const dx = x1 - x0;
        const dy = y1 - y0;
        const len = Math.hypot(dx, dy) || 1;
        const nx = dy / len;
        const ny = -dx / len;
        const sunDot = nx * 0.65 - ny * 0.55;
        const shade = 0.86 + sunDot * 0.22;

        // Quad split into 2 triangles from eave edge to inset ridge edge
        pushTri(x0, y0, eaveH, x1, y1, eaveH, tx1, ty1, ridgeZ, shade);
        pushTri(x0, y0, eaveH, tx1, ty1, ridgeZ, tx0, ty0, ridgeZ, shade);

        // Top cap fan triangle
        if (insetRatio < 0.95) {
          pushTri(tx0, ty0, ridgeZ, tx1, ty1, ridgeZ, cx, cy, ridgeZ + 0.15, 1.02);
        }
      }

      const endVertex = positions.length / 3;
      this.roofSpans.push({
        startVertex,
        vertexCount: endVertex - startVertex,
        lng: cLng,
        lat: cLat,
        lastElev: 0,
        buildingIndex: bIdx,
      });
      built++;
    }

    if (positions.length > 0) {
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geom.computeVertexNormals();
      this.disposableGeoms.push(geom);
      this.mergedRoofGeom = geom;

      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.78,
        metalness: 0.06,
        side: THREE.DoubleSide,
      });
      this.disposableMats.push(mat);

      const mesh = new THREE.Mesh(geom, mat);
      this.roofGroup.add(mesh);
    }
  }

  private buildInstancedTrees() {
    const trees = this.bundle.trees;
    if (trees.length === 0) return;

    const palette = getSeason3DPalette(this.season);

    const trunkGeom = new THREE.CylinderGeometry(0.38, 0.62, 4.2, 6);
    trunkGeom.rotateX(Math.PI / 2);
    trunkGeom.translate(0, 0, 2.1);

    // 3 organic canopy clusters per tree for a lush, realistic park look
    const lowerCrownGeom = new THREE.IcosahedronGeometry(3.2, 1);
    lowerCrownGeom.scale(1.05, 1.05, 0.85);
    lowerCrownGeom.translate(0, 0, 6.2);

    const upperCrownGeom = new THREE.IcosahedronGeometry(2.4, 1);
    upperCrownGeom.scale(0.95, 0.95, 0.92);
    upperCrownGeom.translate(0.6, -0.4, 8.3);

    const sideCrownGeom = new THREE.IcosahedronGeometry(2.1, 1);
    sideCrownGeom.translate(-0.9, 0.6, 6.9);

    this.disposableGeoms.push(trunkGeom, lowerCrownGeom, upperCrownGeom, sideCrownGeom);

    const trunkMat = new THREE.MeshStandardMaterial({
      color: palette.treeTrunkColor,
      roughness: 0.92,
    });
    const crownMatLower = new THREE.MeshStandardMaterial({
      color: palette.treeCrownColors[0],
      roughness: 0.84,
    });
    const crownMatUpper = new THREE.MeshStandardMaterial({
      color: palette.treeCrownColors[1],
      roughness: 0.8,
    });
    const crownMatSide = new THREE.MeshStandardMaterial({
      color: palette.treeCrownColors[2],
      roughness: 0.82,
    });
    this.treeCrownMaterials = [crownMatLower, crownMatUpper, crownMatSide];
    this.disposableMats.push(trunkMat, crownMatLower, crownMatUpper, crownMatSide);

    this.treeTrunks = new THREE.InstancedMesh(trunkGeom, trunkMat, trees.length);
    this.treeCrownsLower = new THREE.InstancedMesh(lowerCrownGeom, crownMatLower, trees.length);
    this.treeCrownsUpper = new THREE.InstancedMesh(upperCrownGeom, crownMatUpper, trees.length);
    this.treeCrownsSide = new THREE.InstancedMesh(sideCrownGeom, crownMatSide, trees.length);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < trees.length; i++) {
      const [lng, lat] = trees[i];
      const scale = 0.85 + ((i * 37) % 45) / 100;
      const rot = ((i * 73) % 360) * (Math.PI / 180);
      const [lx, ly] = this.toLocalMeters(lng, lat, 0);
      dummy.position.set(lx, ly, 0);
      dummy.rotation.set(0, 0, rot);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();

      this.treeTrunks.setMatrixAt(i, dummy.matrix);
      this.treeCrownsLower.setMatrixAt(i, dummy.matrix);
      this.treeCrownsUpper.setMatrixAt(i, dummy.matrix);
      this.treeCrownsSide.setMatrixAt(i, dummy.matrix);
      this.treeMeta.push({ lng, lat, scale, rot });
    }

    this.treeTrunks.instanceMatrix.needsUpdate = true;
    this.treeCrownsLower.instanceMatrix.needsUpdate = true;
    this.treeCrownsUpper.instanceMatrix.needsUpdate = true;
    this.treeCrownsSide.instanceMatrix.needsUpdate = true;

    this.treeGroup.add(this.treeTrunks);
    this.treeGroup.add(this.treeCrownsLower);
    this.treeGroup.add(this.treeCrownsUpper);
    this.treeGroup.add(this.treeCrownsSide);
  }

  public syncTerrainElevations(map: MapLibreMap, force = false) {
    if (this.terrainSynced && !force) return;
    this.terrainSynced = true;
    const dummy = new THREE.Object3D();
    if (
      this.treeTrunks &&
      this.treeCrownsLower &&
      this.treeCrownsUpper &&
      this.treeCrownsSide
    ) {
      for (let i = 0; i < this.treeMeta.length; i++) {
        const meta = this.treeMeta[i];
        const elev = map.queryTerrainElevation([meta.lng, meta.lat]) ?? 0;
        const [lx, ly] = this.toLocalMeters(meta.lng, meta.lat, 0);
        dummy.position.set(lx, ly, elev);
        dummy.rotation.set(0, 0, meta.rot);
        dummy.scale.set(meta.scale, meta.scale, meta.scale);
        dummy.updateMatrix();
        this.treeTrunks.setMatrixAt(i, dummy.matrix);
        this.treeCrownsLower.setMatrixAt(i, dummy.matrix);
        this.treeCrownsUpper.setMatrixAt(i, dummy.matrix);
        this.treeCrownsSide.setMatrixAt(i, dummy.matrix);
      }
      this.treeTrunks.instanceMatrix.needsUpdate = true;
      this.treeCrownsLower.instanceMatrix.needsUpdate = true;
      this.treeCrownsUpper.instanceMatrix.needsUpdate = true;
      this.treeCrownsSide.instanceMatrix.needsUpdate = true;
    }

    if (this.mergedRoofGeom) {
      const posAttr = this.mergedRoofGeom.getAttribute('position') as THREE.BufferAttribute;
      let changed = false;
      for (const span of this.roofSpans) {
        const elev = map.queryTerrainElevation([span.lng, span.lat]) ?? 0;
        const delta = elev - span.lastElev;
        if (Math.abs(delta) > 0.05) {
          for (let v = span.startVertex; v < span.startVertex + span.vertexCount; v++) {
            posAttr.setZ(v, posAttr.getZ(v) + delta);
          }
          span.lastElev = elev;
          changed = true;
        }
      }
      if (changed) {
        posAttr.needsUpdate = true;
      }
    }

    for (const d of this.domeMeshes) {
      const elev = map.queryTerrainElevation([d.lng, d.lat]) ?? 0;
      d.mesh.position.z = elev + d.eaveHeight;
    }

    map.triggerRepaint();
  }

  public setSeason(season: SeasonMode) {
    this.season = season;
    const palette = getSeason3DPalette(season);
    this.sunLight.color.set(palette.sunColor);
    this.sunLight.intensity = palette.sunIntensity;
    for (let i = 0; i < this.treeCrownMaterials.length; i++) {
      this.treeCrownMaterials[i].color.set(palette.treeCrownColors[i % 3]);
    }
    this.map?.triggerRepaint();
  }

  public setVisibility(opts: { buildings: boolean; trees: boolean }) {
    this.roofGroup.visible = opts.buildings;
    this.treeGroup.visible = opts.trees;
    this.map?.triggerRepaint();
  }

  onAdd(map: MapLibreMap, gl: WebGL2RenderingContext) {
    this.map = map;
    this.renderer = new THREE.WebGLRenderer({
      canvas: map.getCanvas(),
      context: gl,
      antialias: true,
    });
    this.renderer.autoClear = false;
  }

  render(_gl: WebGL2RenderingContext, options: CustomRenderMethodInput) {
    if (!this.renderer) return;

    const projMatrix = new THREE.Matrix4().fromArray(
      Array.from(options.defaultProjectionData.mainMatrix)
    );
    const localToMercator = new THREE.Matrix4()
      .makeTranslation(this.originMercator.x, this.originMercator.y, 0)
      .scale(new THREE.Vector3(this.meterScale, -this.meterScale, this.meterScale));

    this.camera.projectionMatrix = projMatrix.multiply(localToMercator);
    this.renderer.resetState();
    this.renderer.render(this.scene, this.camera);
  }

  onRemove() {
    for (const g of this.disposableGeoms) g.dispose();
    for (const m of this.disposableMats) m.dispose();
    this.disposableGeoms = [];
    this.disposableMats = [];
    this.roofSpans = [];
    this.domeMeshes = [];
    this.mergedRoofGeom = null;
    this.renderer = null;
    this.map = null;
  }
}
