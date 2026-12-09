/** Scene layout in metres (1 unit = 1 m). Router and laptop are exactly 3 m apart. */
export const DESK_TOP = 0.76
export const DISTANCE = 3

export const ROUTER_POS: [number, number, number] = [-DISTANCE / 2, DESK_TOP, -0.04]
export const LAPTOP_POS: [number, number, number] = [DISTANCE / 2, DESK_TOP, -0.04]
export const LAPTOP_YAW = -0.55

/** Antenna, in router-local coordinates. */
export const ANTENNA = {
  x: 0.1,
  z: -0.075,
  jointY: 0.072,
  height: 0.2,
  radiusTop: 0.0062,
  radiusBottom: 0.0092,
}

export const ANTENNA_TIP: [number, number, number] = [
  ROUTER_POS[0] + ANTENNA.x,
  ROUTER_POS[1] + ANTENNA.jointY + ANTENNA.height + 0.006,
  ROUTER_POS[2] + ANTENNA.z,
]

export const ANTENNA_MID: [number, number, number] = [
  ROUTER_POS[0] + ANTENNA.x,
  ROUTER_POS[1] + ANTENNA.jointY + ANTENNA.height * 0.55,
  ROUTER_POS[2] + ANTENNA.z,
]

/** Approximate centre of the laptop screen in world space. */
export const LAPTOP_SCREEN: [number, number, number] = [LAPTOP_POS[0] + 0.073, DESK_TOP + 0.12, LAPTOP_POS[2] - 0.12]

export const CYAN = '#22D3EE'
export const VIOLET = '#8B5CF6'
