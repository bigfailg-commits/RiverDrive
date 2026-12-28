import * as THREE from "three";

const clamp = THREE.MathUtils.clamp;
const damp = THREE.MathUtils.damp;

export class VehicleController {
  constructor(vehicle, world, input) {
    this.vehicle = vehicle;
    this.world = world;
    this.input = input;
    this.velocity = new THREE.Vector3();
    this.forward = new THREE.Vector3();
    this.right = new THREE.Vector3();
    this.speed = 0;
    this.steering = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.roll = 0;
    this.suspensionOffset = 0;
    this.suspensionVelocity = 0;
    this.lastAcceleration = 0;
    this.handbrake = false;
  }

  reset() {
    const point = this.world.spawnPoint;
    const tangent = this.world.spawnTangent;
    // Road geometry is raised 0.22 m above the spline centre line.
    this.vehicle.group.position.set(point.x, point.y + 0.195, point.z);
    this.yaw = Math.atan2(tangent.x, -tangent.z);
    this.vehicle.group.rotation.set(0, this.yaw, 0);
    this.velocity.set(0, 0, 0);
    this.speed = 0;
    this.steering = 0;
    this.pitch = 0;
    this.roll = 0;
    this.suspensionOffset = 0;
    this.suspensionVelocity = 0;
    this.vehicle.updateWheels(0, 0, 0);
  }

  isDown(keyCode, virtualName) {
    return this.input.down(keyCode) || this.input.virtualDown(virtualName);
  }

  update(deltaTime) {
    const dt = Math.min(deltaTime, 0.033);
    const throttle = this.isDown("KeyW", "throttle") || this.isDown("ArrowUp", "throttle");
    const brake = this.isDown("KeyS", "brake") || this.isDown("ArrowDown", "brake");
    const left = this.isDown("KeyA", "left") || this.isDown("ArrowLeft", "left");
    const right = this.isDown("KeyD", "right") || this.isDown("ArrowRight", "right");
    const handbrake = this.isDown("Space", "handbrake");
    this.handbrake = handbrake;

    this.forward.set(Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.right.set(Math.cos(this.yaw), 0, Math.sin(this.yaw));
    let forwardSpeed = this.velocity.dot(this.forward);
    const lateralSpeed = this.velocity.dot(this.right);

    const throttleForce = 10.8 * clamp(1 - Math.max(forwardSpeed, 0) / 58, 0.12, 1);
    let longitudinalForce = 0;
    if (throttle) {
      longitudinalForce += forwardSpeed < -0.5 ? 21 : throttleForce;
    }
    if (brake) {
      longitudinalForce -= forwardSpeed > 0.8 ? 24 : 7.5;
    }
    this.velocity.addScaledVector(this.forward, longitudinalForce * dt);

    // Rolling and aerodynamic drag, in m/s², independent of the frame rate.
    const velocityLength = this.velocity.length();
    if (velocityLength > 0.02) {
      const dragAcceleration = 0.26 + velocityLength * velocityLength * 0.0026;
      this.velocity.addScaledVector(this.velocity.clone().normalize(), -dragAcceleration * dt);
    }

    forwardSpeed = this.velocity.dot(this.forward);
    const steeringInput = (right ? 1 : 0) - (left ? 1 : 0);
    this.steering = damp(this.steering, steeringInput, 5.8, dt);

    const maxRoadWheelAngle = 0.48 / Math.pow(1 + Math.abs(forwardSpeed) / 18, 2);
    const wheelAngle = this.steering * maxRoadWheelAngle;
    const yawRate = forwardSpeed / 2.72 * Math.tan(wheelAngle);
    this.yaw += yawRate * dt;

    this.forward.set(Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.right.set(Math.cos(this.yaw), 0, Math.sin(this.yaw));

    const newLongitudinal = this.velocity.dot(this.forward);
    let newLateral = this.velocity.dot(this.right);
    const nextPosition = this.vehicle.group.position.clone().addScaledVector(this.velocity, dt);
    const nearest = this.world.road.nearest(nextPosition.x, nextPosition.z);
    const onRoad = nearest.distance < 6.2;

    // Lateral tyre grip is reduced on gravel and dramatically reduced with the handbrake.
    const lateralGrip = onRoad ? (handbrake ? 1.25 : 8.5) : (handbrake ? 0.65 : 2.8);
    newLateral *= Math.exp(-lateralGrip * dt);
    this.velocity.copy(this.forward).multiplyScalar(newLongitudinal)
      .addScaledVector(this.right, newLateral);

    if (handbrake) {
      this.velocity.multiplyScalar(Math.exp(-2.2 * dt));
    }
    if (!onRoad) {
      this.velocity.multiplyScalar(Math.exp(-(nearest.distance > 26 ? 1.5 : 0.48) * dt));
    }

    this.vehicle.group.position.addScaledVector(this.velocity, dt);
    const position = this.vehicle.group.position;
    const finalNearest = this.world.road.nearest(position.x, position.z);
    const groundedHeight = finalNearest.distance < 6.5
      ? finalNearest.point.y + 0.22
      : this.world.heightAt(position.x, position.z);
    const targetBodyHeight = groundedHeight - 0.025;
    const verticalAcceleration = (targetBodyHeight - position.y) * 36 - this.suspensionVelocity * 10;
    this.suspensionVelocity += verticalAcceleration * dt;
    this.suspensionOffset += this.suspensionVelocity * dt;
    this.suspensionOffset = clamp(this.suspensionOffset, -0.18, 0.18);
    position.y = targetBodyHeight + this.suspensionOffset;

    const acceleration = (this.velocity.length() - velocityLength) / Math.max(dt, 0.001);
    this.pitch = damp(this.pitch, clamp(-acceleration * 0.006, -0.08, 0.08), 5, dt);
    this.roll = damp(this.roll, clamp(-yawRate * 0.055, -0.1, 0.1), 5, dt);
    this.vehicle.group.rotation.set(this.pitch, this.yaw, this.roll);
    this.speed = this.velocity.dot(this.forward);
    this.vehicle.updateWheels(this.speed, dt, this.steering);
    this.lastAcceleration = acceleration;

    return {
      speedKmh: Math.round(Math.abs(this.speed) * 3.6),
      gear: this.speed < -0.7 ? "R" : this.speed < 0.7 ? "N" : "D",
      rpm: clamp(Math.abs(this.speed) / 58 * 100, 4, 100),
      handbrake,
      nearest: finalNearest,
      onRoad,
      steering: this.steering,
      cameraMode: null
    };
  }

  setIdle(deltaTime) {
    if (this.vehicle.group.position.y < -100) this.reset();
  }
}
