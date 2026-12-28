import {addContentToElement} from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory"

// Each object is an independent, authored anchor on the bench. No controls
// or screen-locked instruction card are needed to operate it.
@component
export class BenchUI extends BaseScriptComponent {
  @input caption: string = "Simulated parts · No camera recognition"
  @input widthCm: number = 34
  @input textSize: number = 30

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      const label = addContentToElement(this.sceneObject,{
        text:this.caption, sizeOverride:new vec2(this.widthCm,3.5),
        textSize:this.textSize, autoResize:false
      })
      label.useTextColorOverride = true
      label.textColorOverride = new vec4(.94,1,1,1)
    })
  }
}
