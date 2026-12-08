// World anchor positions (metres, Y up). Ground contact points unless noted.
export type Anchors = Record<string, [number, number, number]>;

/**
 * STREET (street runs along X, facades on z=0 facing +Z, road z 7.55..14, ground y=0, road y=-0.14)
 * - haroldDoor:    Harold standing just inside his open doorway (porch floor height 0.6).
 * - porchTop:      where Jake stands on the porch facing the door (deck y=0.6).
 * - stepSit:       ground point under Jake sitting on the porch steps (he sits on the 0.45 m tread; seat = y+0.47).
 * - yardPath:      on the flagstone path in Harold's front yard (between fence gate and steps).
 * - sidewalk:      sidewalk in front of Harold's gate.
 * - scooterStop:   where the scooter parks on the road at the curb (road surface).
 * - greenDoor:     the old woman standing in the green house's open doorway (porch y=0.45).
 * - greenPorchTop: where Jake stands on the green house porch facing the door.
 * - neighborStand: neighbour handing the envelope, in Harold's yard beside the path (faces +X toward yardPath).
 * - forSaleSign:   base of the FOR SALE sign (Harold's yard, left of the path).
 * - haroldDoorHinge / greenDoorHinge: hinge side x of each front door (info only).
 * - interiorTable: centre of the table (top y=1.35) seen through Harold's open door.
 */
export const STREET: Anchors = {
  haroldDoor: [0, 0.6, -0.3],
  porchTop: [0, 0.6, 1.05],
  stepSit: [0, -0.02, 2.36],
  yardPath: [0, 0, 4.4],
  sidewalk: [0, 0.03, 6.7],
  scooterStop: [1.9, -0.14, 8.6],
  greenDoor: [14, 0.45, -0.3],
  greenPorchTop: [14, 0.45, 1.0],
  neighborStand: [-1.15, 0, 4.25],
  forSaleSign: [-2.5, 0, 4.4],
  haroldDoorHinge: [-0.5, 0.6, 0],
  greenDoorHinge: [13.5, 0.45, 0],
  interiorTable: [0.3, 1.35, -3.3],
};

/**
 * LIVING (room floor y=0, back wall z=-3 with window, left wall x=-4 with front door, open toward +Z)
 * - table:       table centre (top surface y=0.77).
 * - jakeSeat:    floor point under Jake's chair (screen right, faces -X toward Harold). Seat height 0.47.
 * - haroldSeat:  floor point under Harold's chair (screen left, faces +X toward Jake).
 * - window:      centre of the window glass (back wall).
 * - windowStand: floor point where Harold stands looking out of the window (back to camera at +Z).
 * - phone:       rotary phone on the side table (top of base).
 * - phoneStand:  floor point where Harold stands holding the receiver.
 * - frontDoor:   floor point inside the front door (left wall).
 * - armchair / lamp / clock / shelf: centres of those props (info only).
 */
export const LIVING: Anchors = {
  table: [0, 0.77, 0],
  jakeSeat: [0.85, 0, 0],
  haroldSeat: [-0.85, 0, 0],
  window: [0, 1.6, -2.95],
  windowStand: [0.55, 0, -2.35],
  phone: [-2.75, 0.68, -1.75],
  phoneStand: [-2.2, 0, -1.25],
  frontDoor: [-3.6, 0, 1.6],
  armchair: [-2.9, 0, -0.55],
  lamp: [-3.4, 0, -2.3],
  clock: [-1.9, 2.15, -2.94],
  shelf: [2.5, 1.2, -2.85],
};

/**
 * SHOP (floor y=0, back wall z=-3.2, counter front face z=-0.55, open toward +Z)
 * - counter:   centre of the counter top (y=1.05).
 * - jakeStand: floor point where Jake waits in front of the order screen (customer side).
 * - clock:     centre of the big wall clock face (back wall).
 * - screen:    centre of the glowing order screen (on the counter, facing +Z).
 * - oven / neon: centres (info only).
 */
export const SHOP: Anchors = {
  counter: [0, 1.05, -1.0],
  jakeStand: [2.05, 0, 0.3],
  clock: [0.2, 2.55, -3.12],
  screen: [1.3, 1.44, -0.98],
  oven: [-2.4, 1.2, -2.6],
  neon: [0.2, 3.38, -3.14],
};
