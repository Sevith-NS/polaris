// Draws the landing's star field and its two parent looks. Millions of soft points a frame go through the Mac's
// graphics chip, add up in 32-bit float, and are then developed like film. The look itself lives in scenes.metal.
//   render <scene> still <width> <height> <t from 0 to 1> <out.png>
//   render <scene> raw <width> <height> <fps> <seconds> [first frame] [frame count]    10-bit frames to standard output
// Scenes: combined, star-trails, currents. See README.md for the commands behind each file.
// ZOOM, GAIN and LIFT step back around the star, turn up the lamp and move the star up, for upright frames.
import Foundation
import ImageIO
import Metal
import UniformTypeIdentifiers

struct U { var res: SIMD2<Float>; var t: Float; var px: Float; var bloom: Float; var levels: Float; var seed: UInt32; var zoom: Float; var gain: Float; var lift: Float; var span: Float; var pad: Float = 0 }
typealias Layer = (fn: String, count: Int)
let scenes: [String: (layers: [Layer], bloom: Float)] = [
  "combined": ([("v_threads", 200_000 * 1_500), ("v_trails2", 6_500 * 1_300), ("v_orbit_dust", 90_000), ("v_star", 5_000)], 0.10),
  "star-trails": ([("v_trails", 9_000 * 1_400), ("v_pole", 60_000)], 0.10),
  "currents": ([("v_current_a", 9_000_000), ("v_current_b", 6_000_000), ("v_dust", 60_000)], 0.08),
]

let a = CommandLine.arguments, env = ProcessInfo.processInfo.environment
guard a.count > 6, let scene = scenes[a[1]], ["still", "raw"].contains(a[2]), let W = Int(a[3]), let H = Int(a[4]) else {
  FileHandle.standardError.write(Data("usage: see the top of render.swift\n".utf8)); exit(2)
}
let raw = a[2] == "raw"
func setting(_ name: String, _ standard: Float) -> Float { env[name].flatMap(Float.init) ?? standard }
let seconds = raw ? Float(a[6])! : setting("SECONDS", 20)

let dev = MTLCreateSystemDefaultDevice()!, queue = dev.makeCommandQueue()!
let source = try! String(contentsOf: URL(fileURLWithPath: a[0]).deletingLastPathComponent().appendingPathComponent("scenes.metal"), encoding: .utf8)
let lib: MTLLibrary
do { lib = try dev.makeLibrary(source: source, options: nil) } catch { FileHandle.standardError.write(Data("\(error)\n".utf8)); exit(1) }

func points(_ fn: String) -> MTLRenderPipelineState {
  let d = MTLRenderPipelineDescriptor()
  d.vertexFunction = lib.makeFunction(name: fn); d.fragmentFunction = lib.makeFunction(name: "f_dot"); d.inputPrimitiveTopology = .point
  let c = d.colorAttachments[0]!
  c.pixelFormat = .rg32Float; c.isBlendingEnabled = true
  c.sourceRGBBlendFactor = .one; c.destinationRGBBlendFactor = .one; c.sourceAlphaBlendFactor = .one; c.destinationAlphaBlendFactor = .one
  return try! dev.makeRenderPipelineState(descriptor: d)
}
func kernel(_ name: String) -> MTLComputePipelineState { try! dev.makeComputePipelineState(function: lib.makeFunction(name: name)!) }
func texture(_ format: MTLPixelFormat, _ w: Int, _ h: Int, _ use: MTLTextureUsage, _ storage: MTLStorageMode = .private) -> MTLTexture {
  let d = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: format, width: w, height: h, mipmapped: false)
  d.usage = use; d.storageMode = storage
  return dev.makeTexture(descriptor: d)!
}
let pipes = scene.layers.map { (points($0.fn), $0.count) }
let down = kernel("k_down"), blurH = kernel("k_blur_h"), blurV = kernel("k_blur_v"), develop = kernel("k_develop")
let light = texture(.rg32Float, W, H, [.renderTarget, .shaderRead])
let small = (0..<2).map { _ in texture(.rg32Float, W / 4, H / 4, [.shaderRead, .shaderWrite]) }
let wide = (0..<2).map { _ in texture(.rg32Float, W / 16, H / 16, [.shaderRead, .shaderWrite]) }
let out = texture(raw ? .bgr10a2Unorm : .bgra8Unorm, W, H, [.shaderRead, .shaderWrite], .shared)

/** One frame. `t` runs from 0 to 1 and closes the loop, because every star and grain has its own life inside it. */
func render(t: Float, frame: Int) {
  var u = U(res: SIMD2(Float(W), Float(H)), t: t, px: Float(H) / 2160, bloom: scene.bloom, levels: raw ? 1023 : 255, seed: UInt32(frame),
            zoom: setting("ZOOM", 1), gain: setting("GAIN", 1), lift: setting("LIFT", 0), span: seconds / 20)
  let size = MemoryLayout<U>.stride, work = queue.makeCommandBuffer()!
  for (i, (pipe, count)) in pipes.enumerated() {
    var from = 0
    while from < count {   // in parts, so the graphics chip never runs out of room for sorted points
      let part = min(count - from, 2_000_000), pass = MTLRenderPassDescriptor()
      pass.colorAttachments[0].texture = light
      pass.colorAttachments[0].loadAction = i == 0 && from == 0 ? .clear : .load
      pass.colorAttachments[0].storeAction = .store
      let e = work.makeRenderCommandEncoder(descriptor: pass)!
      e.setRenderPipelineState(pipe)
      e.setVertexBytes(&u, length: size, index: 0)
      e.drawPrimitives(type: .point, vertexStart: from, vertexCount: part)
      e.endEncoding()
      from += part
    }
  }
  let e = work.makeComputeCommandEncoder()!
  for (step, textures) in [(down, [light, small[0]]), (blurH, [small[0], small[1]]), (blurV, [small[1], small[0]]),
                           (down, [small[0], wide[0]]), (blurH, [wide[0], wide[1]]), (blurV, [wide[1], wide[0]]), (develop, [light, small[0], wide[0], out])] {
    e.setComputePipelineState(step)
    for (i, x) in textures.enumerated() { e.setTexture(x, index: i) }
    e.setBytes(&u, length: size, index: 0)
    let to = textures.last!
    e.dispatchThreads(MTLSize(width: to.width, height: to.height, depth: 1), threadsPerThreadgroup: MTLSize(width: 16, height: 16, depth: 1))
  }
  e.endEncoding()
  work.commit(); work.waitUntilCompleted()
  if let error = work.error { FileHandle.standardError.write(Data("\(error)\n".utf8)); exit(1) }
}

var bytes = [UInt8](repeating: 0, count: W * H * 4)
func read() { out.getBytes(&bytes, bytesPerRow: W * 4, from: MTLRegionMake2D(0, 0, W, H), mipmapLevel: 0) }

if raw {
  let frames = Int(seconds * Float(a[5])!), first = a.count > 7 ? Int(a[7])! : 0, count = a.count > 8 ? Int(a[8])! : frames
  for i in 0..<count {
    let n = (first + i) % frames
    autoreleasepool { render(t: Float(n) / Float(frames), frame: n) }
    read()
    var done = 0
    while done < bytes.count {
      let wrote = bytes[done...].withUnsafeBytes { write(1, $0.baseAddress!, $0.count) }
      if wrote <= 0 { exit(1) }
      done += wrote
    }
  }
} else {
  render(t: Float(a[5])!, frame: 0)
  read()
  let layout = CGImageAlphaInfo.noneSkipFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue
  let picture = CGContext(data: &bytes, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: layout)!.makeImage()!
  let file = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[6]) as CFURL, UTType.png.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(file, picture, nil); CGImageDestinationFinalize(file)
}
