import { Group, Mesh, MeshLambertMaterial, PlaneGeometry } from 'three'
import { Batch, texture } from './geometry'
import { backOfStand, floor } from './layout'
import { sectors } from '../data/sectors'

export function scoreboard(message = '') {
  const width = 7,
    height = 4
  const [x, y, z] = [1.9, floor('sur', sectors.sur.rows + 1) + 3.72, backOfStand('sur') + 3.97]
  const group = new Group()
  const body = new Batch()
  body.box([x, y, z], width + 0.26, height + 0.24, 0.55, '#38251e')
  for (const side of [-1, 1]) {
    body.box([x + side * (width / 2 + 0.07), y, z - 0.28], 0.14, height + 0.23, 0.12, '#6e4a36')
    body.box([x, y + side * (height / 2 + 0.06), z - 0.28], width, 0.12, 0.12, '#76523e')
    const post = x + side * 2.58
    body.box([post, y - 2.36, z + 0.38], 0.2, 4.35, 0.27, '#604d3e')
    body.box([post, y - 3.4, z + 0.41], 0.44, 0.15, 0.59, '#826853')
    body.beam([post, y - 2.35, z + 0.41], [post, y - 3.78, z + 1.27], 0.072, '#7a624f')
  }
  body.box([x, y - 0.9, z + 0.44], width - 0.48, 0.18, 0.24, '#6b5040')
  const support = body.mesh()
  support.castShadow = support.receiveShadow = true
  const map = texture(420, 240, (ctx) => {
    ctx.fillStyle = '#302021'
    ctx.fillRect(0, 0, 420, 240)
    ctx.fillStyle = '#483032'
    for (let j = 2; j < 240; j += 4) for (let i = 2; i < 420; i += 4) ctx.fillRect(i, j, 2, 2)
    if (message) {
      ctx.fillStyle = '#ffdfae'
      ctx.textAlign = 'center'
      ctx.font = '600 32px sans-serif'
      ctx.fillText(message, 210, 130, 382)
    }
  })
  const face = new Mesh(new PlaneGeometry(width, height), new MeshLambertMaterial({ map }))
  face.rotation.y = Math.PI
  face.position.set(x, y, z - 0.294)
  face.receiveShadow = true
  group.add(support, face)
  return { group, support }
}
