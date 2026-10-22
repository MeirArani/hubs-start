export const avatarControls = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false,
  jump: false,
  heading: 0,
  camTheta: 0,
  camPhi: 0,
  camGamma: 0,
};

export function setAvatarControls({
  forward = false,
  backward = false,
  left = false,
  right = false,
  sprint = false,
  jump = false,
  heading = 0,
  camTheta = 0,
  camPhi = 0,
  camGamma = 0,
}: {
  forward?: boolean;
  backward?: boolean;
  left?: boolean;
  right?: boolean;
  sprint?: boolean;
  jump?: boolean;
  heading?: number;
  camTheta: number;
  camPhi: number;
  camGamma: number;
}) {
  avatarControls.forward = forward;
  avatarControls.backward = backward;
  avatarControls.left = left;
  avatarControls.right = right;
  avatarControls.sprint = sprint;
  avatarControls.jump = jump;
  avatarControls.heading = heading;
  avatarControls.camTheta = camTheta;
  avatarControls.camPhi = camPhi;
  avatarControls.camGamma = camGamma;
}
