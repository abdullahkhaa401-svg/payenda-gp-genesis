const text = {
  site:['بازگشت به سایت','Back to site'],
  display:['تصویر و زبان','Display & language'], mix:['صدا و کنترل','Sound & controls'],
  gear:['دنده','Gear'], speed:['سرعت','Speed'], offTrack:['خروج از مسیر','Off track'],
  lang:['EN','فارسی'], language:['زبان','Language'], back:['بازگشت','Back'],
  options:['تنظیمات','Settings'], garage:['گاراژ','Garage'], exit:['منوی اصلی','Main menu'],
  start:['شروع مسابقه','Start race'], startTrial:['شروع زمان‌گیری','Start time trial'], startPractice:['شروع تمرین','Start practice'],
  race:['مسابقه سریع','Quick race'], timeTrial:['زمان‌گیری','Time trial'], practice:['تمرین','Practice'],
  grid:['۳ دور • ۸ خودرو','3 laps • 8 cars'], solo:['۱ دور • انفرادی','1 lap • Solo'], free:['تمرین آزاد • دور نامحدود','Free practice • Unlimited laps'],
  paint:['طرح بدنه','Livery'], black:['مشکی و طلایی','Black & gold'], white:['سفید و آبی','White & blue'],
  red:['قرمز و مشکی','Red & black'], silver:['نقره‌ای و فیروزه‌ای','Silver & teal'],
  rotate:['چرخش نما','Orbit view'], spec:['فرمولی • تک‌نفره • چهار چرخ روباز','Formula • Single seat • Open wheel'],
  camera:['دوربین','Camera'], shake:['لرزش دوربین','Camera shake'], chase:['تعقیب','Chase'], cockpit:['کابین','Cockpit'],
  tcam:['بالای کابین','T-Cam'], nose:['دماغه','Nose'], quality:['کیفیت تصویر','Graphics quality'],
  auto:['خودکار','Auto'], low:['پایین','Low'], medium:['متوسط','Medium'], high:['بالا','High'],
  fps:['سقف نرخ فریم','FPS limit'], sensitivity:['حساسیت فرمان','Steering sensitivity'],
  volume:['صدای اصلی','Master volume'], engineVolume:['موتور','Engine'], effectsVolume:['جلوه‌های صوتی','Effects'],
  defaults:['تنظیمات اولیه','Restore defaults'], drive:['حرکت با کلیدهای جهت یا','Drive with arrows or'],
  keys:['ترمز را در توقف نگه دارید تا دنده‌عقب فعال شود.','Hold brake at rest to reverse.'],
  recover:['بازگردانی خودرو','Recover car'], pause:['توقف','Pause'], paused:['بازی متوقف شد','Paused'], resume:['ادامه','Resume'],
  retry:['شروع دوباره','Restart'], results:['نتیجه مسابقه','Results'], total:['زمان کل','Total time'], pb:['رکورد شخصی','Personal best'],
  best:['بهترین دور','Best lap'], pos:['جایگاه','Position'], lap:['دور','Lap'], lapTime:['زمان دور','Lap time'], gap:['فاصله با صدر','To leader'],
  ineligible:['پس از بازیابی خودرو رکورد ثبت نمی‌شود.','Recovery used. Records disabled.'],
  wrong:['جهت اشتباه','Wrong way'], go:['حرکت','GO'], left:['فرمان به چپ','Steer left'], right:['فرمان به راست','Steer right'],
  gas:['گاز','Gas'], brake:['ترمز','Brake'], timing:['رکورد','Best'], pit:['بدون ثبت رکورد','Unranked']
}
export type Translate = (key:keyof typeof text)=>string
export const translate = (language:'fa'|'en'):Translate => key => text[key][language==='fa'?0:1]
