import { useState } from 'react'
import * as Location from 'expo-location'
import { WebView } from 'react-native-webview'
import { Button, Line } from '@/components/BotaoGrande'
import { ensure } from '@/lib/firebase'
type Point = { lat: number; lng: number }
export function MapPin({
  lat,
  lng,
  address,
  save,
}: {
  lat: number | null
  lng: number | null
  address: string
  save: (p: Point) => void
}) {
  const [center, set] = useState<Point>()
  return (
    <>
      <Button
        kind="light"
        title={center ? 'Fechar mapa' : 'Marcar no mapa'}
        onPress={async () => {
          if (center) return set(undefined)
          if (lat != null && lng != null) return set({ lat, lng })
          ensure(
            (await Location.requestForegroundPermissionsAsync()).granted,
            'Permita o uso da localização para centralizar o mapa.',
          )
          const match = address ? (await Location.geocodeAsync(address).catch(() => []))[0] : null
          const pos =
            match ||
            (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }))
              .coords
          set({ lat: pos.latitude, lng: pos.longitude })
        }}
      />
      {lat != null && lng != null && (
        <Line>
          Pino • {lat.toFixed(6)}, {lng.toFixed(6)}
        </Line>
      )}
      {center && (
        <>
          <Line>Arraste o mapa até a casa ficar no alvo e toque em Fixar.</Line>
          <WebView
            style={{ height: 360 }}
            userAgent="BornelliDistribuidora/2 Android br.com.gabrielbboranga.distribuidora"
            originWhitelist={['*']}
            onShouldStartLoadWithRequest={(r) =>
              r.url === 'about:blank' || r.url.startsWith('data:text/html')
            }
            onMessage={(e) => {
              const p = JSON.parse(e.nativeEvent.data) as Point
              if (Math.abs(p.lat) <= 85 && Math.abs(p.lng) <= 180) {
                save(p)
                set(undefined)
              }
            }}
            source={{ html: mapHtml(center) }}
          />
        </>
      )}
    </>
  )
}
function mapHtml(p: Point) {
  return `<meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;overflow:hidden;background:#def}#map{position:absolute;inset:0;touch-action:none}img{position:absolute;width:256px;height:256px;pointer-events:none}b{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);border:4px solid #b00;border-radius:50%;width:14px;height:14px;pointer-events:none}nav{position:absolute;padding:8px}button{font:bold 20px sans-serif;padding:10px}footer{position:absolute;bottom:0;background:white}</style><div id=map></div><b></b><nav><button onclick="zoom(1)">+</button><button onclick="zoom(-1)">−</button><button onclick="fix()">Fixar</button></nav><footer>© OpenStreetMap contributors • openstreetmap.org/copyright</footer>
<script>const m=document.querySelector('#map'),pi=Math.PI;let z=17,n=256*2**z,x=(${p.lng}+180)/360*n,y=(1-Math.asinh(Math.tan(${p.lat}*pi/180))/pi)/2*n
function paint(){m.innerHTML='';for(let i=Math.floor((x-innerWidth/2)/256);i<=(x+innerWidth/2)/256;i++)for(let j=Math.floor((y-innerHeight/2)/256);j<=(y+innerHeight/2)/256;j++){let a=new Image();a.src='https://tile.openstreetmap.org/'+z+'/'+i+'/'+j+'.png';a.style.left=i*256-x+innerWidth/2+'px';a.style.top=j*256-y+innerHeight/2+'px';m.appendChild(a)}}
function zoom(d){if(z+d>19||z+d<3)return;z+=d;n*=2**d;x*=2**d;y*=2**d;paint()}
let start;m.onpointerdown=e=>{start=e;m.setPointerCapture(e.pointerId)};m.onpointermove=e=>{if(start)m.style.transform='translate('+(e.clientX-start.clientX)+'px,'+(e.clientY-start.clientY)+'px)'};m.onpointerup=e=>{if(!start)return;x+=start.clientX-e.clientX;y+=start.clientY-e.clientY;start=null;m.style.transform='';paint()}
function fix(){window.ReactNativeWebView.postMessage(JSON.stringify({lat:Math.atan(Math.sinh(pi*(1-2*y/n)))*180/pi,lng:x/n*360-180}))}paint()</script>`
}
