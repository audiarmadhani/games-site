// Online races. The race server is a Worker of its own, `sideways-rooms`, because a Pages site can't hold rooms.
// Its code is in ../sideways/server. Passing requests on keeps it on the same address as the game.
export const onRequest = ({ request, env }) => env.SIDEWAYS_ROOMS.fetch(request);
