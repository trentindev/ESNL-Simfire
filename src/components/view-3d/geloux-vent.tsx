// Traînées de vent animées : elles glissent sur la carte dans le sens du vent,
// plus vite et plus longues quand le vent forcit.
import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStores } from "../../use-stores";
import { elevationToViewUnit, ftToViewUnit, planeHeight } from "./helpers";

const NOMBRE = 900;

export const GelouxVent = () => {
  const { simulation: sim } = useStores();
  const geom = useRef<THREE.BufferGeometry>(null);
  const particules = useMemo(() => Array.from({ length: NOMBRE }, () => ({
    x: Math.random(), y: Math.random(), vie: Math.random(),
  })), []);
  const positions = useMemo(() => new Float32Array(NOMBRE * 6), []);
  const couleurs = useMemo(() => new Float32Array(NOMBRE * 6), []);

  useFrame((_, dt) => {
    if (!geom.current || !sim.dataReady) return;
    const h = planeHeight(sim);
    const r = ftToViewUnit(sim), rz = elevationToViewUnit(sim);
    // Vent affiché en km/h, comme dans les indicateurs.
    const kmh = sim.wind.speed / sim.config.windScaleFactor * 1.609344;
    const vers = THREE.MathUtils.degToRad(sim.wind.direction + 180); // direction vers laquelle souffle le vent
    const vx = Math.sin(vers), vy = Math.cos(vers);
    const vitesse = 0.004 + kmh * 0.0016;     // unités de vue par seconde
    const longueur = 0.006 + kmh * 0.0006;
    const pas = Math.min(dt, 0.05);
    particules.forEach((p, i) => {
      p.x += vx * vitesse * pas;
      p.y += vy * vitesse * pas / h;
      p.vie -= pas * 0.35;
      if (p.vie <= 0 || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) {
        p.x = Math.random(); p.y = Math.random(); p.vie = 0.6 + Math.random() * 0.4;
      }
      const X = p.x, Y = p.y * h;
      const z = sim.cellAt(Math.min(X / r, sim.config.modelWidth - 1), Math.min(Y / r, sim.config.modelHeight - 1))
        .baseElevation * rz + 0.006;
      const k = i * 6;
      positions[k] = X - vx * longueur; positions[k + 1] = Y - vy * longueur; positions[k + 2] = z;
      positions[k + 3] = X; positions[k + 4] = Y; positions[k + 5] = z;
      // Queue transparente (noire en mélange additif), tête blanche, qui s'estompe en fin de vie.
      const a = Math.min(1, p.vie * 2) * (kmh < 1 ? 0 : 0.9);
      couleurs.fill(0, k, k + 3);
      couleurs[k + 3] = a; couleurs[k + 4] = a; couleurs[k + 5] = a;
    });
    geom.current.attributes.position.needsUpdate = true;
    geom.current.attributes.color.needsUpdate = true;
  });

  return (
    /* eslint-disable react/no-unknown-property */
    <lineSegments renderOrder={2} frustumCulled={false}>
      <bufferGeometry ref={geom}>
        <bufferAttribute attach="attributes-position" count={NOMBRE * 2} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={NOMBRE * 2} array={couleurs} itemSize={3} />
      </bufferGeometry>
      <lineBasicMaterial vertexColors={true} transparent={true} blending={THREE.AdditiveBlending} depthTest={false} />
    </lineSegments>
    /* eslint-enable react/no-unknown-property */
  );
};
