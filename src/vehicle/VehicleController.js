import * as THREE from "three";

export class VehicleController {
  constructor(vehicle, world, input) {
    this.vehicle = vehicle;
    this.world = world;
    this.input = input;
    this.speed = 0;
    this.steering = 0;
    this.yaw = 0;
  }

  reset() {
    const point = this.world.spawnPoint;
    const tangent = this.world.spawnTangent;
    this.vehicle.group.position.set(point.x, point.y + 0.1, point.z);
    this.yaw = Math.atan2(tangent.x, -tangent.z);
    this.vehicle.group.rotation.y = this.yaw;
    this.speed = 0;
    this.steering = 0;
  }

  update(deltaTime) {
    const forward = this.input.down("KeyW") || this.input.down("ArrowUp");
    const reverse = this.input.down("KeyS") || this.input.down("ArrowDown");
    const left = this.input.down("KeyA") || this.input.down("ArrowLeft");
    const right = this.input.down("KeyD") || this.input.down("ArrowRight");
    const handbrake = this.input.down("Space");

    if (forward) this.speed += 20 * deltaTime;

    if (reverse) {
      if (this.speed > 1) this.speed -= 31 * deltaTime;
      else this.speed -= 11 * deltaTime;
    }

    if (!forward && !reverse) {
      this.speed *= Math.pow(0.986, deltaTime * 60);
    }
    if (handbrake) this.speed *= Math.pow(0.93, deltaTime * 60);

    this.speed = THREE.MathUtils.clamp(this.speed, -13, 62);

    const steeringInput = (right ? 1 : 0) - (left ? 1 : 0);
    this.steering = THREE.MathUtils.damp(
      this.steering, steeringInput, 7, deltaTime
    );

    const speedFactor = Math.min(Math.abs(this.speed) / 14, 1);
    this.yaw +=
      this.steering *
      speedFactor *
      (this.speed >= 0 ? 1 : -1) *
      1.12 *
      deltaTime *
      (handbrake ? 1.45 : 1);

    const position = this.vehicle.group.position;
    position.x += Math.sin(this.yaw) * this.speed * deltaTime;
    position.z -= Math.cos(this.yaw) * this.speed * deltaTime;

    const nearest = this.world.road.nearest(position.x, position.z);
    const targetHeight = nearest.distance < 7.5
      ? nearest.point.y + 0.11
      : this.world.heightAt(position.x, position.z) + 0.48;

    position.y = THREE.MathUtils.damp(position.y, targetHeight, 12, deltaTime);

    if (nearest.distance > 8) this.speed *= Math.pow(0.986, deltaTime * 60);
    if (nearest.distance > 23) this.speed *= Math.pow(0.94, deltaTime * 60);

    this.vehicle.group.rotation.y = this.yaw;
    this.vehicle.updateWheels(this.speed, deltaTime, this.steering);

    return {
      speedKmh: Math.round(Math.abs(this.speed) * 3.6),
      gear: this.speed < -0.5 ? "R" : this.speed < 0.5 ? "N" : "D",
      rpm: Math.min(100, Math.abs(this.speed) / 62 * 100),
      handbrake,
      nearest
    };
  }
}
