import {random, useCurrentFrame} from 'remotion';
import {PALETTE} from '../palette';
import {Ball, Blob, Box, Car, Cyl, Mailbox, Painted, ParkingMeter, Plant, Sign, polygon, type V3} from './props';
import {House, Tree} from './Street';

// Cenários do episódio. O chão é y = 0 e o plano dos personagens fica perto de z = 0.

const Lights = ({ambient, sun, amb = 1.6, dir = 1.3}: {ambient: string; sun: string; amb?: number; dir?: number}) => (
  <>
    <ambientLight color={ambient} intensity={amb} />
    <directionalLight color={sun} intensity={dir} position={[-4, 7, 6]} />
  </>
);

const Floor = ({color, line, step = 0.9}: {color: string; line: string; step?: number}) => (
  <>
    <Box at={[0, -0.1, 0]} size={[30, 0.2, 14]} color={color} />
    {Array.from({length: 29}, (_, i) => (
      <Box key={`x${i}`} at={[(i - 14) * step, 0.002, 0]} size={[0.012, 0.002, 14]} color={line} />
    ))}
    {Array.from({length: 13}, (_, i) => (
      <Box key={`z${i}`} at={[0, 0.002, (i - 6) * step]} size={[30, 0.002, 0.012]} color={line} />
    ))}
  </>
);

const Window = ({at, w, h, sky, frame = '#3A3F4A'}: {at: V3; w: number; h: number; sky: string; frame?: string}) => (
  <group position={at}>
    <Box at={[0, 0, 0]} size={[w + 0.14, h + 0.14, 0.05]} color={frame} />
    <Box at={[0, 0, 0.03]} size={[w, h, 0.02]} color={sky} glow />
    <Box at={[0, 0, 0.05]} size={[0.05, h, 0.02]} color={frame} />
    <Box at={[0, 0, 0.05]} size={[w, 0.05, 0.02]} color={frame} />
  </group>
);

export const WallClock = ({at}: {at: V3}) => (
  <group position={at}>
    <Cyl at={[0, 0, 0]} r={0.3} h={0.05} color="#2F333C" rot={[Math.PI / 2, 0, 0]} />
    <Cyl at={[0, 0, 0.03]} r={0.26} h={0.02} color="#F0E8D9" rot={[Math.PI / 2, 0, 0]} glow />
    <Box at={[0, 0.08, 0.05]} size={[0.025, 0.18, 0.01]} color="#171717" glow />
    <Box at={[0.05, 0.02, 0.05]} size={[0.13, 0.025, 0.01]} color="#171717" glow />
  </group>
);

export const BankInterior = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <Lights ambient="#FFF1DC" sun="#FFF6E8" amb={1.7} dir={1.1} />
      <Floor color="#8FA9BF" line="#7C94AA" />
      <Box at={[0, 2.5, -4]} size={[30, 5, 0.2]} color="#D9CBAE" />
      <Box at={[0, 0.45, -3.86]} size={[30, 0.9, 0.06]} color="#9B8467" />
      {[-4.6, 4.9].map((x) => (
        <Window key={x} at={[x, 2.15, -3.86]} w={1.9} h={1.9} sky="#BFE0F2" />
      ))}
      <Sign at={[0.2, 2.9, -3.84]} size={[2.6, 0.55]} text="BANCO CENTRAL" bg="#2F4A63" color="#F0E8D9" />
      <WallClock at={[2.35, 2.85, -3.84]} />
      {/* ar-condicionado quebrado, com a fita tremendo */}
      <group position={[-2.1, 2.9, -3.8]} rotation={[0, 0, -0.06]}>
        <Box at={[0, 0, 0]} size={[1.25, 0.42, 0.3]} color="#E4E4DE" />
        {[-0.1, 0, 0.1].map((y) => (
          <Box key={y} at={[0, y - 0.02, 0.16]} size={[1.05, 0.025, 0.01]} color="#8A8F96" />
        ))}
        <Box at={[0.35, -0.32, 0.17]} size={[0.04, 0.24, 0.01]} color={PALETTE.tension} rot={[0, 0, Math.sin(frame * 0.9) * 0.25]} />
      </group>
      {/* balcão com vidro */}
      <Box at={[0.7, 0.52, -2.2]} size={[4.8, 1.04, 0.6]} color="#7A5640" />
      <Box at={[0.7, 1.07, -2.2]} size={[5.0, 0.07, 0.75]} color="#C9B690" />
      {[-1.7, -0.1, 1.5, 3.1].map((x) => (
        <Box key={x} at={[x, 1.55, -2.2]} size={[0.06, 0.9, 0.06]} color="#A99A78" />
      ))}
      <Box at={[0.7, 2.02, -2.2]} size={[4.86, 0.06, 0.08]} color="#A99A78" />
      {[-5.9, 6.1].map((x) => (
        <Cyl key={x} at={[x, 2, -3.2]} r={0.28} h={4} color="#E7DCC4" />
      ))}
      <Plant at={[-3.5, 0, -3.2]} s={1.1} />
      <Plant at={[4.3, 0, -2.6]} s={0.9} />
      {/* mesinha de montar das crianças */}
      <Box at={[-3.0, 0.4, -1.7]} size={[0.8, 0.08, 0.6]} color="#3E7A4C" />
      {[['#C0392B', -0.2], ['#E0B33A', 0], ['#3567A8', 0.2]].map(([color, dx]) => (
        <Box key={color} at={[-3 + Number(dx), 0.5, -1.7]} size={[0.14, 0.12, 0.14]} color={String(color)} />
      ))}
      <Box at={[-3.0, 0.19, -1.7]} size={[0.6, 0.36, 0.4]} color="#2F5C3A" />
    </>
  );
};

const FarBuildings = ({colors, z = -9}: {colors: string[]; z?: number}) => (
  <>
    {colors.map((color, i) => {
      const x = (i - (colors.length - 1) / 2) * 3.4;
      const h = 3 + random(`h${i}`) * 2;
      return (
        <group key={i} position={[x, 0, z]}>
          <Box at={[0, h / 2, 0]} size={[3.2, h, 1]} color={color} />
          {Array.from({length: 6}, (_, w) => (
            <Box key={w} at={[((w % 3) - 1) * 0.85, h - 0.8 - Math.floor(w / 3) * 1.1, 0.52]} size={[0.45, 0.6, 0.02]} color="#5C7086" />
          ))}
        </group>
      );
    })}
  </>
);

const Road = ({walk = '#B4AC9C', road = '#4A4E57'}: {walk?: string; road?: string}) => (
  <>
    <Box at={[0, -0.1, 0.9]} size={[50, 0.2, 3.8]} color={walk} />
    {Array.from({length: 31}, (_, i) => (
      <Box key={i} at={[i * 1.3 - 19, 0.002, 0.9]} size={[0.015, 0.002, 3.8]} color="#8E877A" />
    ))}
    <Box at={[0, -0.22, -4.2]} size={[50, 0.2, 6.4]} color={road} />
    {Array.from({length: 17}, (_, i) => (
      <Box key={i} at={[i * 2.4 - 19, -0.115, -4.6]} size={[1.1, 0.01, 0.1]} color="#D9D3B8" />
    ))}
    <Box at={[0, -0.2, -8.2]} size={[50, 0.2, 2]} color="#8B857A" />
  </>
);

/** Calçada em frente ao banco, de dia ou no fim da tarde. */
export const BankStreet = ({dusk}: {dusk?: boolean}) => (
  <>
    <fog attach="fog" args={[dusk ? '#B98A76' : '#BFD6E6', 14, 40]} />
    <Lights ambient={dusk ? '#EAD0D0' : '#EAF2FF'} sun={dusk ? '#FFC49A' : '#FFF2D8'} amb={1.5} dir={1.5} />
    <Road />
    <FarBuildings colors={['#A8765C', '#C9B18A', '#8C9AA8', '#B98C6A', '#9AA58C', '#C4A584', '#8996A6']} />
    <ParkingMeter at={[-2.6, 0, -0.85]} />
    <Cyl at={[3.9, 1.3, -0.9]} r={0.06} h={2.6} color="#4A4F59" />
    <Sign at={[3.9, 2.55, -0.82]} size={[1.0, 0.36]} text="BANCO" bg="#2F4A63" color="#F0E8D9" />
    <Tree at={[-5.2, -0.1, -1.4]} size={1.1} />
    <Tree at={[6.0, -0.1, -7.6]} />
  </>
);

export const Police = () => (
  <>
    <Lights ambient="#DCE6F0" sun="#FFF0D8" amb={1.5} dir={1} />
    <Floor color="#7E7468" line="#6D6459" />
    <Box at={[0, 2.5, -3]} size={[30, 5, 0.2]} color="#8EA09A" />
    <Box at={[0, 0.55, -2.86]} size={[30, 1.1, 0.06]} color="#6B7C76" />
    <Sign at={[-0.1, 2.75, -2.84]} size={[2.4, 0.46]} text="DELEGACIA" bg="#2C3E66" color="#F0E8D9" />
    <Painted
      at={[-2.7, 1.9, -2.84]}
      size={[1.7, 1.1]}
      draw={(ctx, w, h) => {
        ctx.fillStyle = '#B58A5A';
        ctx.fillRect(0, 0, w, h);
        ['#F0E8D9', '#E5D8B9', '#DCE3EA', '#F2D54E', '#F0E8D9', '#E5D8B9'].forEach((color, i) => {
          ctx.fillStyle = color;
          ctx.fillRect(w * (0.06 + (i % 3) * 0.32), h * (0.1 + Math.floor(i / 3) * 0.45), w * 0.22, h * 0.32);
        });
      }}
    />
    <Window at={[2.9, 2.1, -2.86]} w={1.5} h={1.3} sky="#7C8CA8" />
    {Array.from({length: 7}, (_, i) => (
      <Box key={i} at={[2.9, 1.55 + i * 0.18, -2.78]} size={[1.52, 0.06, 0.02]} color="#C9C3B0" />
    ))}
    <WallClock at={[1.5, 2.7, -2.84]} />
    <Box at={[0.5, 0.8, 0.45]} size={[2.0, 0.09, 0.7]} color="#6B4A34" />
    <Box at={[0.5, 0.38, 0.5]} size={[1.9, 0.76, 0.5]} color="#59402E" />
    <Box at={[0.55, 0.86, 0.45]} size={[0.5, 0.02, 0.36]} color="#F0E8D9" />
    <Cyl at={[0.05, 1.0, 0.3]} r={0.03} h={0.32} color="#2B2E35" />
    <Cyl at={[0.05, 1.2, 0.3]} r={0.16} r2={0.08} h={0.14} color={PALETTE.hope} />
  </>
);

const Sky = ({stars = true, moon = [3.4, 3.7, -12], moonR = 0.5}: {stars?: boolean; moon?: V3; moonR?: number}) => (
  <>
    <Ball at={moon} r={moonR} color="#F4EED4" glow />
    {stars
      ? Array.from({length: 70}, (_, i) => (
          <Ball key={i} at={[random(`sx${i}`) * 30 - 15, 2.2 + random(`sy${i}`) * 5, -14]} r={0.018 + random(`sr${i}`) * 0.022} color="#DCE4F4" glow />
        ))
      : null}
  </>
);

/** Frente de casa simples, à noite: varanda, porta de tela, gramado seco e caixa de correio. */
export const PorchHouse = ({mailOpen = 0, car}: {mailOpen?: number; car?: boolean}) => (
  <>
    <fog attach="fog" args={['#1C2433', 11, 34]} />
    <Lights ambient="#8FA3C4" sun="#9DB6E0" amb={1.35} dir={0.9} />
    <Sky />
    <Box at={[0, -0.1, 0]} size={[40, 0.2, 14]} color="#4C4A32" />
    <Box at={[-0.6, 0.004, 1.6]} size={[1.2, 0.01, 4]} color="#6B6A66" />
    {/* casa */}
    <Box at={[-0.6, 1.35, -2.4]} size={[4.4, 2.7, 1.6]} color="#7A6A58" />
    <mesh position={[-0.6, 2.7, -3.35]}>
      <extrudeGeometry args={[polygon([[-2.5, 0], [0, 1.15], [2.5, 0]]), {depth: 2.1, bevelEnabled: false}]} />
      <meshStandardMaterial color="#35303A" roughness={1} />
    </mesh>
    <Box at={[-0.6, 2.55, -1.1]} size={[4.7, 0.12, 1.1]} color="#4A3A30" />
    {[-2.8, 1.6].map((x) => (
      <Box key={x} at={[x, 1.28, -0.62]} size={[0.12, 2.5, 0.12]} color="#8C7A64" />
    ))}
    <Box at={[-0.6, 0.09, -1.15]} size={[4.7, 0.18, 1.3]} color="#6A5444" />
    <Box at={[-0.6, 1.2, -1.57]} size={[0.95, 2.05, 0.04]} color="#2A211C" />
    {Array.from({length: 7}, (_, i) => (
      <Box key={i} at={[-0.99 + i * 0.13, 1.2, -1.54]} size={[0.012, 1.95, 0.01]} color="#8A8F96" />
    ))}
    {[-2.0, 0.85].map((x) => (
      <Window key={x} at={[x, 1.55, -1.56]} w={0.85} h={0.9} sky={x < 0 ? PALETTE.warm : '#2A3446'} frame="#2A211C" />
    ))}
    <Box at={[-0.6, 2.38, -1.3]} size={[0.22, 0.12, 0.22]} color="#FFE2A8" glow />
    <pointLight position={[-0.6, 2.2, -0.7]} color={PALETTE.warm} intensity={7} distance={7} decay={1.4} />
    <Blob at={[-0.6, 0.2, -1.0]} size={[3.4, 1.4]} color={PALETTE.warm} opacity={0.35} />
    {Array.from({length: 18}, (_, i) => (
      <Box key={i} at={[-8 + i * 0.32 + (i > 8 ? 9.6 : 0), 0.35, -1.7]} size={[0.07, 0.7, 0.05]} color="#9A917E" />
    ))}
    <House x={-6.8} w={3} h={2.4} wall="#465062" lit={[false, true]} z={-7} />
    <House x={6.4} w={3.2} h={2.6} wall="#4E4A5A" lit={[false, false]} z={-7} />
    <Tree at={[3.9, 0, -2.6]} size={1.15} />
    <Mailbox at={[2.4, 0, 0.1]} open={mailOpen} />
    {car ? <Car at={[5.3, 0, -0.9]} color="#C0933F" sign /> : null}
  </>
);

export const Sofa = ({at}: {at: V3}) => (
  <group position={at}>
    <Box at={[0, 0.26, 0]} size={[2.5, 0.34, 0.85]} color="#8A5A4A" />
    <Box at={[0, 0.75, -0.34]} size={[2.5, 0.72, 0.2]} color="#7A4D3F" />
    {[-1.32, 1.32].map((x) => (
      <Box key={x} at={[x, 0.46, 0]} size={[0.2, 0.74, 0.9]} color="#6F463A" />
    ))}
  </group>
);

const FamilyPhoto = ({at}: {at: V3}) => (
  <Painted
    at={at}
    size={[0.46, 0.34]}
    px={400}
    draw={(ctx, w, h) => {
      ctx.fillStyle = '#6B4A34';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#E5D8B9';
      ctx.fillRect(w * 0.07, h * 0.09, w * 0.86, h * 0.82);
      [0.24, 0.42, 0.6, 0.77].forEach((x, i) => {
        ctx.fillStyle = ['#526F91', '#A65A6A', '#5F7D62', '#B06A34'][i];
        ctx.fillRect(w * (x - 0.07), h * 0.55, w * 0.14, h * 0.34);
        ctx.fillStyle = '#C49A74';
        ctx.beginPath();
        ctx.arc(w * x, h * 0.46, w * 0.065, 0, 7);
        ctx.fill();
      });
    }}
  />
);

export const LivingRoom = ({tv = true}: {tv?: boolean}) => {
  const frame = useCurrentFrame();
  const flick = 0.55 + random(`tv${Math.floor(frame / 5)}`) * 0.45;
  return (
    <>
      <Lights ambient="#B9A6C4" sun="#FFD9A8" amb={1.05} dir={0.7} />
      <Floor color="#5C4436" line="#4A362B" step={0.45} />
      <Box at={[0, 2.5, -2.6]} size={[30, 5, 0.2]} color="#6E6A7C" />
      <Box at={[0.2, 0.006, 0.2]} size={[4.2, 0.012, 2.2]} color="#7A4E46" />
      <Window at={[-2.7, 1.95, -2.46]} w={1.2} h={1.1} sky="#1D2740" />
      {[-3.45, -1.95].map((x) => (
        <Box key={x} at={[x, 1.9, -2.4]} size={[0.34, 1.5, 0.06]} color="#8A6A4A" />
      ))}
      <Box at={[2.5, 0.28, -1.9]} size={[1.3, 0.56, 0.6]} color="#4A342C" />
      <Box at={[2.5, 0.95, -1.9]} size={[1.05, 0.78, 0.55]} color="#2B2622" />
      <Box at={[2.42, 0.96, -1.61]} size={[0.74, 0.56, 0.02]} color={tv ? '#9FB8D8' : '#1B2028'} glow />
      <Box at={[2.9, 0.96, -1.61]} size={[0.1, 0.4, 0.02]} color="#8A7A60" />
      {tv ? <pointLight position={[2.3, 1.0, -1.0]} color="#9FC0FF" intensity={3.5 * flick} distance={5} /> : null}
      <FamilyPhoto at={[2.5, 1.52, -1.8]} />
      <Cyl at={[-1.9, 0.75, -1.9]} r={0.025} h={1.5} color="#2B2E35" />
      <Cyl at={[-1.9, 1.6, -1.9]} r={0.2} r2={0.34} h={0.32} color="#E8C877" glow />
      <pointLight position={[-1.9, 1.5, -1.5]} color={PALETTE.warm} intensity={5} distance={6} />
    </>
  );
};

export const Kitchen = ({morning, wall = '#B7A98A'}: {morning?: boolean; wall?: string}) => (
  <>
    <Lights ambient={morning ? '#FFF0DA' : '#C9BCD0'} sun={morning ? '#FFE9C0' : '#FFCF94'} amb={morning ? 1.6 : 1.15} dir={morning ? 1.2 : 0.7} />
    <Floor color="#9C8C74" line="#85775F" step={0.55} />
    <Box at={[0, 2.5, -2.4]} size={[30, 5, 0.2]} color={wall} />
    <Window at={[0.1, 2.0, -2.26]} w={1.3} h={1.0} sky={morning ? '#CDE8F6' : '#1D2740'} />
    <Box at={[-1.2, 0.45, -2.0]} size={[2.6, 0.9, 0.6]} color="#6F8A86" />
    <Box at={[-1.2, 0.93, -2.0]} size={[2.7, 0.07, 0.68]} color="#D9CFBA" />
    {[-1.9, -1.1, -0.3].map((x) => (
      <Box key={x} at={[x, 0.55, -1.68]} size={[0.05, 0.22, 0.02]} color="#D9CFBA" />
    ))}
    <Box at={[2.4, 0.95, -1.9]} size={[0.9, 1.9, 0.7]} color="#E4E4DE" />
    <Box at={[2.4, 1.3, -1.54]} size={[0.9, 0.03, 0.01]} color="#8A8F96" />
    <Box at={[2.1, 1.55, -1.53]} size={[0.05, 0.3, 0.03]} color="#8A8F96" />
  </>
);

export const KitchenTable = ({at}: {at: V3}) => (
  <group position={at}>
    <Box at={[0, 0.74, 0]} size={[1.5, 0.08, 0.8]} color="#8A6242" />
    {[-0.65, 0.65].map((x) => (
      <Box key={x} at={[x, 0.36, 0]} size={[0.09, 0.72, 0.09]} color="#6B4A34" />
    ))}
  </group>
);

export const Chair = ({x, y = 0, z, flip}: {x: number; y?: number; z: number; flip?: boolean}) => (
  <group position={[x, y, z - 0.22]} scale={[flip ? -1 : 1, 1, 1]}>
    <Box at={[0, 0.36, 0]} size={[0.5, 0.07, 0.45]} color="#5A3E2C" />
    <Box at={[-0.24, 0.72, 0]} size={[0.07, 0.8, 0.45]} color="#5A3E2C" />
    {[-0.2, 0.2].map((dx) => (
      <Box key={dx} at={[dx, 0.17, 0]} size={[0.06, 0.34, 0.4]} color="#4A3224" />
    ))}
  </group>
);

export const CardRoom = () => (
  <>
    <Lights ambient="#A49AC0" sun="#FFD9A8" amb={0.95} dir={0.6} />
    <Floor color="#4A382E" line="#3C2D25" step={0.5} />
    <Box at={[0, 2.5, -2.8]} size={[30, 5, 0.2]} color="#4E4A66" />
    <Painted
      at={[-2.4, 1.95, -2.66]}
      size={[0.9, 1.15]}
      draw={(ctx, w, h) => {
        ctx.fillStyle = '#A63737';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#E5D8B9';
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.4, w * 0.24, 0, 7);
        ctx.fill();
        ctx.fillRect(w * 0.18, h * 0.72, w * 0.64, h * 0.08);
      }}
    />
    <Window at={[2.5, 1.95, -2.66]} w={1.1} h={0.95} sky="#1D2740" />
    <Cyl at={[0, 2.75, -0.2]} r={0.012} h={0.9} color="#171717" />
    <Cyl at={[0, 2.25, -0.2]} r={0.1} r2={0.34} h={0.24} color="#2F5C3A" />
    <Ball at={[0, 2.12, -0.2]} r={0.09} color="#FFE7B0" glow />
    <pointLight position={[0, 2.0, 0.2]} color={PALETTE.warm} intensity={9} distance={6} decay={1.4} />
  </>
);

/** Mesa de jogo com cartas e garrafas; desenhe depois de quem está atrás dela. */
export const CardTable = () => (
  <group position={[0, 0, 0.35]}>
    <Cyl at={[0, 0.7, 0]} r={0.78} h={0.07} color="#2F6B4A" />
    <Cyl at={[0, 0.66, 0]} r={0.82} h={0.05} color="#5A3E2C" />
    <Cyl at={[0, 0.33, 0]} r={0.09} h={0.66} color="#4A3224" />
    {Array.from({length: 11}, (_, i) => (
      <Box key={i} at={[random(`cx${i}`) * 0.9 - 0.45, 0.741 + i * 0.001, random(`cz${i}`) * 0.7 - 0.35]} size={[0.13, 0.004, 0.18]} color="#FFF8EE" rot={[0, random(`cr${i}`) * 3, 0]} />
    ))}
    {[[0.02, 0.1], [-0.12, 0.48], [0.14, 0.38]].map(([x, z]) => (
      <group key={x} position={[x, 0.74, z]}>
        <Cyl at={[0, 0.1, 0]} r={0.045} h={0.2} color="#6B3F1E" />
        <Cyl at={[0, 0.25, 0]} r={0.018} h={0.1} color="#6B3F1E" />
      </group>
    ))}
  </group>
);

export type HouseKind = 'barraco' | 'rosas' | 'casarao';

/** As três casas dos endereços. Cada uma centrada em x. */
export const AddressHouse = ({kind, x = 0, night}: {kind: HouseKind; x?: number; night?: boolean}) => (
  <group position={[x, 0, 0]}>
    {kind === 'barraco' ? (
      <group position={[0, 0, -2.6]}>
        <Box at={[0, 1.0, 0]} size={[3.2, 2.0, 1.4]} color="#6E5F4E" />
        <mesh position={[0, 2.0, -0.85]} rotation={[0, 0, 0.05]}>
          <extrudeGeometry args={[polygon([[-1.85, 0], [-0.1, 0.8], [1.85, 0]]), {depth: 1.8, bevelEnabled: false}]} />
          <meshStandardMaterial color="#3A302B" />
        </mesh>
        {Array.from({length: 9}, (_, i) => (
          <Box key={i} at={[-1.45 + i * 0.36, 1.0, 0.71]} size={[0.025, 1.95, 0.01]} color="#4A3F34" />
        ))}
        <Box at={[-0.85, 1.15, 0.73]} size={[0.65, 0.65, 0.02]} color={night ? '#E9B45A' : '#2A3446'} glow />
        <Box at={[-0.85, 1.15, 0.75]} size={[0.85, 0.09, 0.02]} color="#8C7A64" rot={[0, 0, 0.5]} />
        <Box at={[0.75, 0.75, 0.73]} size={[0.7, 1.45, 0.03]} color="#2A211C" rot={[0, 0, -0.04]} />
        <Box at={[0.75, 1.15, 0.76]} size={[0.95, 0.12, 0.02]} color="#8C7A64" rot={[0, 0, -0.35]} />
      </group>
    ) : null}
    {kind === 'rosas' ? (
      <group position={[0, 0, -2.6]}>
        <Box at={[0, 1.1, 0]} size={[3.3, 2.2, 1.4]} color="#C9B690" />
        <mesh position={[0, 2.2, -0.85]}>
          <extrudeGeometry args={[polygon([[-1.9, 0], [0, 0.95], [1.9, 0]]), {depth: 1.8, bevelEnabled: false}]} />
          <meshStandardMaterial color="#8A4A3A" />
        </mesh>
        {[-0.95, 0.95].map((wx) => (
          <Window key={wx} at={[wx, 1.35, 0.72]} w={0.65} h={0.7} sky="#BFE0F2" frame="#F0E8D9" />
        ))}
        <Box at={[0, 0.72, 0.73]} size={[0.62, 1.42, 0.03]} color="#6B4A34" />
        <Box at={[0, 0.12, 1.0]} size={[3.5, 0.24, 0.6]} color="#9B8467" />
        {Array.from({length: 22}, (_, i) => (
          <group key={i} position={[-1.65 + i * 0.157 + (i > 10 ? 0.12 : 0), 0.34 + random(`ro${i}`) * 0.18, 1.35]}>
            <Ball at={[0, -0.12, 0]} r={0.11} color={PALETTE.hope} />
            <Ball at={[0, 0.02, 0.06]} r={0.06} color="#C0392B" />
          </group>
        ))}
      </group>
    ) : null}
    {kind === 'casarao' ? (
      <group position={[0, 0, -3.4]}>
        <Ball at={[-2.8, -1.5, -1]} r={2.8} color="#5F7D4A" />
        <Ball at={[3.0, -1.7, -1]} r={2.9} color="#678A52" />
        <Box at={[0, 1.75, 0]} size={[3.8, 2.6, 1.4]} color="#E7DCC4" />
        <Box at={[0, 3.12, 0.05]} size={[4.1, 0.18, 1.7]} color="#4A4F63" />
        <mesh position={[0, 3.2, -0.85]}>
          <extrudeGeometry args={[polygon([[-2.0, 0], [-1.3, 0.65], [1.3, 0.65], [2.0, 0]]), {depth: 1.8, bevelEnabled: false}]} />
          <meshStandardMaterial color="#35394A" />
        </mesh>
        {[-1.25, 0, 1.25].map((wx) => (
          <group key={wx}>
            <Window at={[wx, 2.45, 0.72]} w={0.6} h={0.68} sky="#BFE0F2" frame="#F0E8D9" />
            {wx !== 0 ? <Window at={[wx, 1.25, 0.72]} w={0.6} h={0.68} sky="#BFE0F2" frame="#F0E8D9" /> : null}
          </group>
        ))}
        <Box at={[0, 0.98, 0.73]} size={[0.7, 1.1, 0.03]} color="#5A3E2C" />
        <Box at={[0, 0.2, 2.0]} size={[1.5, 0.12, 3.0]} color="#8B857A" rot={[0.22, 0, 0]} />
        <Box at={[0, 0.22, 0]} size={[3.9, 0.46, 1.5]} color="#9B9486" />
      </group>
    ) : null}
  </group>
);

export const Neighborhood = ({night}: {night?: boolean}) => (
  <>
    <fog attach="fog" args={[night ? '#1C2433' : '#CFE0EA', 12, 36]} />
    <Lights ambient={night ? '#8296BC' : '#EAF2FF'} sun={night ? '#9DB6E0' : '#FFF2D8'} amb={night ? 1.15 : 1.5} dir={night ? 0.8 : 1.4} />
    {night ? <Sky /> : null}
    <Box at={[0, -0.12, -3]} size={[50, 0.2, 8]} color={night ? '#3A4030' : '#8C9A5C'} />
    <Box at={[0, -0.1, 1.2]} size={[50, 0.2, 2.6]} color={night ? '#5A5F6A' : '#B4AC9C'} />
    <Tree at={[-4.0, 0, -2.4]} />
    <Tree at={[4.2, 0, -2.8]} size={1.2} />
  </>
);
