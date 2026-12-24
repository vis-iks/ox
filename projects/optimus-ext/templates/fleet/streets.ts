import { type LngLat, pathLength } from 'optimus-ext/geo';

/** A stretch of street between two crossings. */
export interface Street {
  readonly name: string;
  /** 1 is a main road, 2 a through road, 3 a small street, and 4 is closed to cars. */
  readonly kind: number;
  readonly path: readonly LngLat[];
  readonly metres: number;
}

/**
 * The larger streets of Amsterdam, enough for an example that finds its way without a server.
 * From OpenStreetMap (© its contributors, ODbL), simplified. Each line is the kind, the number of the
 * name in `NAMES` and the encoded path.
 */
const NAMES = [
  '\'s-Gravesandeplein|\'s-Gravesandestraat|Admiraal De Ruijterweg|Afrikanerplein|Albert Cuypstraat|Alexanderplein|Amstel|Amsteldijk|Amstelstraat|Amstelveenseweg|Anne Frankstraat|Apollolaan',
  'Beethovenstraat|Bernard Kochstraat|Beukenplein|Beukenweg|Bilderdijkstraat|Blauwbrug|Bloemgracht|Bos en Lommerweg|Breitnerstraat|Brouwersgracht|Ceintuurbaan|Concertgebouwplein',
  'Cornelis Krusemanstraat|Cornelis Schuytstraat|Cruquiuskade|Czaar Peterstraat|Dageraadsbrug|Dam|Damrak|De Clercqstraat|De Lairessestraat|De Ruijterkade|Droogbak|Eerste Constantijn Huygensstraat',
  'Ferdinand Bolstraat|Foeliestraat|Frans Halsstraat|Frederik Hendrikplantsoen|Frederik Hendrikstraat|Frederiksplein|Geldersekade|Gooiseweg|Haarlemmer Houttuinen|Haarlemmerplein|Haarlemmerstraat',
  'Haarlemmerweg|Herengracht|Hobbemakade|Hobbemastraat|Hoofdweg|Houtmankade|Hugo de Grootplein|IJ-tunnel|Jan Evertsenstraat|Jan Pieter Heijestraat|Jan Schaeferbrug|Jan van Galenstraat',
  'Joh.M. Coenenstraat|Jonas Daniël Meijerplein|Kalverstraat|Kamerlingh Onneslaan|Kattenburgergracht|Kattenburgerplein|Kattenburgerstraat|Keizersgracht|Kinkerstraat|Kloveniersburgwal|Koninginneweg',
  'Koningsplein|Kostverlorenstraat|Krugerplein|Krugerstraat|Leidseplein|Leidsestraat|Marathonweg|Maritzstraat|Marnixstraat|Martelaarsgracht|Mauritskade|Meester Visserplein|Michiel de Ruijtertunnel',
  'Middenweg|Nassaukade|Nassauplein|Nieuwe Amstelbrug|Nieuwe Doelenstraat|Nieuwe Foeliestraat|Nieuwe Spiegelstraat|Nieuwe Westerdokstraat|Nieuwezijds Voorburgwal|Nobelweg|Odebrug|Olympiaplein',
  'Olympiaweg|Oostelijke Handelskade|Oostenburgergracht|Oosterpark|Oostertoegang|Overtoom|Paleisstraat|Panamalaan|Paulus Potterstraat|Piet Heinkade|Planciusstraat|Plantage Kerklaan',
  'Plantage Middenlaan|Plantage Parklaan|Postjesweg|President Steynstraat|Prins Bernhardplein|Prins Hendrikkade|Prinsengracht|Raadhuisstraat|Reguliersbreestraat|Reguliersgracht|Rembrandtplein',
  'Rhijnspoorplein|Roelof Hartplein|Roelof Hartstraat|Roetersstraat|Rokin|Rozengracht|Ruyschstraat|Sarphatipark|Sarphatistraat|Schalk Burgerstraat|Singel|Spaarndammerstraat|Spiegelgracht|Spui',
  'Spuistraat|Stadhouderskade|Stadionweg|Sumatrakade|Surinameplein|Surinamestraat|Tosaristraat|Tweede Hugo de Grootstraat|Tweede Nassaustraat|Utrechtsestraat|Valeriusplein|Valkenburgerstraat',
  'Van Baerlestraat|Van Beuningenplein|Van Hallstraat|Van Limburg Stirumstraat|Van Woustraat|Vijzelstraat|Waterlooplein|Weesperplein|Weesperstraat|Weesperzijde|Westeinde|Westerdoksdijk|Westermarkt',
  'Westerpark|Westerstraat|Weteringlaan|Weteringschans|Wibautstraat|Wijttenbachstraat|Willem de Zwijgerlaan|Willemsparkweg|Wittenburgergracht|Zeeburgerdijk|Zeeburgerstraat|Zeilstraat|Zoutkeetsgracht',
  'the main road',
].join('|').split('|');
const LINES = [
  '2000oiq~H}~~\\aAcAcA{D 2001mzq~Ha__]nEuB 2002mru~Hids\\nAuC`GwHbBkAtGgB 2002qlt~Hq|s\\mUjF}FnEoFjI 2002qlt~Hq|s\\H_@|PgD^g@ 2002qts~H}zt\\wCzU 2002qts~H}zt\\}BlTApC 2002qts~H}zt\\fCsI 2003}|o~Hog_]wCuF',
  '3004iop~Hqwy\\?pK 3004qqp~Hucz\\fAbK 3004g_q~Hc}{\\rFpY`Ez] 2005ghr~Hou_]\\k@ 2005igr~H{v_]jAyE 2005kcr~Ha_`]q@j@ 2006m~r~Hgwz\\r@mHLyWhAyEz@o@ 2007aiq~Hqx|\\`Di@pJaE 2007mxp~H}_}\\bHyEvLiLjFwCjN{EdAeA',
  '3008mwr~H{p{\\W}O 2009snp~H_js\\mMbEeBw@oA_B 2009snp~H_js\\}ABmI~CwB}@ 2009}{o~Hwps\\uQvE 2009gro~Hmus\\Kc@iHxD 2009cqo~Heys\\g@p@BdA 2009cqo~Heys\\hAd@GhC{@Ti@mA 2010cps~Hat}\\RgAOO 2010ojs~Hi}}\\sDfH',
  '2010ojs~Hi}}\\sAjC{AbA 2010ojs~Hi}}\\|AmC 2011{to~Hcpu\\VqAWaTl@uCOcJu@wCWoSp@qH_@S 2011{to~Hcpu\\i@qGi@m`@ 2011owo~Hczv\\YoWn@yG^L 2011ojo~Hgvx\\Bv@yFjIsApN_@M 2012_zo~Ha}w\\dC`A 2013cqo~Heys\\nEyL',
  '2014o}p~Har_]cBhA 2015s`q~Hwo_]yBjA 2015usp~Hoy_]yHlF 2016ous~Hkgv\\tB\\rCe@`NiI 2016ous~Hkgv\\eIyD 2016usr~Hkyv\\mIlF 2017_zr~Hqi|\\~@~DEv@ 3018ugt~Hmpw\\}Gcd@GaAVD 2019whu~Hmtr\\o@aCeGyJ',
  '2019mru~Hids\\qC{DcEC 2019qmv~Hkis\\lO] 2020owo~Hczv\\cFV 3021ipu~H}vy\\uQl`@ 3021kku~He`z\\}CfH 3021ciu~Hemz\\N`AwA|I 3021qfu~H}yz\\qAvK 2022q`p~Hujy\\kB{\\ 2022{fp~H_~z\\|AlT 2022ulp~Hyz{\\}B_L',
  '2022mxp~H}_}\\xFbW 2023wxp~H_cx\\hAvEnA`C 2024cqo~Heys\\e@Re@wB}G}a@ 2025s~o~Hkyv\\cBReG|D 2026{_s~Hisb]X`o@StB 3027gzs~Heib]rW|f@|@t@ 2028s}r~Hm}`]PEsA}@ 4029i`t~Hwsz\\iBgA 4030sct~H_vz\\gW{]VS',
  '2031ips~Hqeu\\^_BE_D_EyX 2032g~o~Hweu\\sE_\\o@}AqBcL 2032}ip~Hyrv\\_Ikd@ 1033sav~Hkuz\\n@_AX_FvFiJ 1033uvu~H}h{\\{F~H_@pAIfEw@V 1033uvu~H}h{\\vAgD@y@ 1033{su~H_p{\\uBhE 1033kbu~Hmh}\\Pp@u@hH',
  '1033kbu~Hmh}\\XIt@yL 3033kbu~Hmh}\\A}Gt@kKN[vAX 2034slu~Hi_{\\cA?@qA_@k@uBuBqB]Fa@ 2034uvu~H}h{\\rBp@vC|Ct@bB 2034uvu~H}h{\\[W 2035ebr~Hoew\\oPbK 2035ebr~Hoew\\|L}H 3036eeq~Hqez\\^c@rQ~A 3036}cp~Hqhz\\sLzC',
  '2036}cp~Hqhz\\pLoBtMpA 2037ers~Hyx}\\_GsH 3038_hq~Hm{y\\tWzB 2039{fu~H}ew\\Vk@h@X 2039{fu~H}ew\\[iFz@_FZE 2039ydu~Hofw\\k@o@[iC`AcG 2040amt~Hatv\\x@ApJ|E 2040glt~Hkwv\\b@~@lJdG 2040{fu~H}ew\\rTtLdCdC',
  '2040ydu~Hofw\\hU~MfAB 4041anq~Hix{\\eEyC 4041anq~Hix{\\w@wM 4041gwq~Hi|{\\~AY 4041gtq~Hc}{\\lC}H 3042myt~Hmn|\\tUtJZo@B{@cRoHi@}@ 1043_io~H}v_]ReBK}D 1043kgo~H}x_]k@cF 1043who~Ha``]{@uKAuDj@oE|A{D',
  '2044}zu~Hcdz\\yEdMwJdScAzCJ|@ 2045gov~H}zx\\bC`Bs@lF 3046giu~Hu{z\\aDtG_BdJsD~H 2047mov~Hqav\\z@dwA 2047mov~Hqav\\Uea@ 2047cpv~Hwcw\\MgYt@_G 3048wdt~H}oy\\Cr@bFZn\\~@ 3048wdt~H}oy\\Fs@za@~A|DwG',
  '3048u{r~Hiwy\\nFgMx@uLMK 3048irr~H_dz\\oGzM[eA 3048irr~H_dz\\fAuM 3048ciu~Hemz\\b_@f]~BRFs@ 3048ciu~Hemz\\RcA|^d\\zBPAr@ 3048}mr~Hif{\\cArR 3048}mr~Hif{\\cAgK_@H 3048aqr~Hgr{\\_@J`AvKiAlPO@',
  '2049q`p~Hujy\\t@dApKV 2049q`p~Hujy\\Sf@{Ey@gFF 2049yqq~H}my\\lAlApKj@nR[ 3050o{q~Haqx\\vJiGp@@ 2051a~r~H}vr\\rGmCxH@ 2051yhq~Hczr\\qAs@g_@L 2051skr~Hi{r\\pc@_B 1052urv~Himx\\J_DmBiB 1052wuv~Hsux\\iMuF',
  '2053glt~Hkwv\\i@\\NjA 1054ers~Hyx}\\dA~@ 2055iqs~Hitr\\uEee@ 2055wss~Hm~r\\gCa[ 2055qxs~H}`t\\PlE 2055qxs~H}`t\\Aj@UoC 2056yrq~Hwhu\\e[xP 2057wvt~Hsg`]qPoG 2058qdt~Hour\\_EwP_AiT 2058{ot~Hyvt\\hBfY',
  '2058cqt~Hadv\\gAnFQxF`C|\\ 2059_zo~Ha}w\\}@y@sEiO 1060syr~Hy}|\\{ElC 4061_is~H{gz\\|EeDzAyCVkD 4061_is~H{gz\\sN_EwFI 2062who~Ha``]_A}CiA{LFsBiE{D 2062yip~Hw~a]dHlKnL|T 2063sss~Hme_]rAwF',
  '2064{vs~Hi~~\\q@gC 2064sss~Hme_]gBbF 2065mxs~Hqb_]cCwIaLmScL{D 3066oht~Heby\\DcA`g@zB~Ay@Xh@ 3066skr~H}}y\\Tt@aJ|P 3066skr~H}}y\\aAXaH|N 3066skr~H}}y\\f@IhAkPNC 3066skr~H}}y\\\\{Q',
  '3066kku~He`z\\nLdIvQbPtAPAbA 3066qfr~Hmf{\\_@tU 3066qfr~Hmf{\\cCrT 3066qfr~Hmf{\\iBoMb@O 3066whr~Hmu{\\b@ItAtL 2067_or~H}vt\\nAzIc@fD 2067c~r~H}qv\\bN~y@ 2067ies~H{kw\\dF|X 3068}es~H_g{\\cOwN',
  '2069csp~Hkxu\\zBn@v@~ApPbbA 4070}}r~H_~y\\fAtE 2071ugu~Hqwv\\l@mEk@_EV}@ 2072wip~Hmx_]gA}@k@eC 2072kmp~Hq~_]eBlA 2072kmp~Hq~_]jAWnAh@ 2073uap~Heo_]cA{B}DkD 4074}hr~Hsox\\C{AeB{B 4075mpr~Hu~x\\dChG',
  '4075_vr~Hijy\\pDrJ 3075_vr~Hijy\\XMq@mA 4075u{r~Hiwy\\|CbI 2076gfo~Hyqt\\kCxI 2077qpp~Hc|_]cBrA 3078emt~Hqnw\\tFrBlGbA 4078emt~Hqnw\\lChBtJlA 3078emt~Hqnw\\gMaH 3078ccs~Hyyw\\}X~O 3078mqr~Hidx\\uPnI',
  '3078mqr~Hidx\\iGlBkH`F 4078mqr~Hidx\\dB}AhDkG 2079o_u~H_e{\\oAiG_AO 1080wkq~H_f}\\qDyL_@cCGwGy@mC 1080ktq~Hce~\\uAeEi@kKaAkF 1080mzq~Ha__]{@oEs@qN_EsH_@`@ 1080kcr~Ha_`]tDtHn@hMv@~F 1080efr~H{l`]dAxL]j@',
  '1080efr~H{l`]`Ah@VnK 1080efr~H{l`]iAeAcEuH_F}M 1080igr~Huq`]aABgKcU 1081ues~Hyx|\\lA|AH] 1081o`s~Hky|\\w@lBU[ 1082{su~H_p{\\|Mgf@l@iE 2083yip~Hw~a]Fs@zJ_Q 1084wzs~Hc~v\\uC?{ByCqAg@qBP',
  '1084wzs~Hc~v\\lNqE~DeF 1084_eu~Hmtw\\pZxO 1084_eu~Hmtw\\yMuGgFA 1084qhr~Hi{w\\uIf@mF~G}E~@uBdB 1084a{u~He}w\\sCaGgIyEsBA 2085qmv~Hclx\\i@bE 1085qmv~Hclx\\cDe@ 2085wlv~Hmpx\\YhC 2086czp~Hej}\\t@fI',
  '3087}es~H_g{\\bEtMj@`@ 2088qys~Hye~\\hEbG`@zC 3089skr~H}}y\\xHvG 3089skr~H}}y\\uEaE 2090}zu~Hcdz\\zH}XlCg@ 3091ohs~Ha|y\\wGiCcAoAUf@uAaA 4091gct~Hqdz\\So@sC_AkFeFyIcPyCsC 4091wxs~Hgez\\Ri@BdBf@I',
  '3091wxs~Hgez\\t@o@QlBZK 4091u_t~Hkez\\qBX 3091u_t~Hkez\\fFi@Il@ 2092cso~Hk|`]mLtS 2092cgo~Hmpa]_K`S 2093evt~Hqq|\\mCeD 2094{to~Hcpu\\]f@VzEfArC`@KMr@xB`F 2095gfo~Hyqt\\cGgH 2096}lt~Hmob]{BrUv@rB',
  '2097u_s~Hq_a]qIx] 2098}sq~Hwb_]fEeC 2098umq~H}f_]fHmE 2098mdq~Hkm_]sKyo@ 2099ocu~Hq}|\\d@c@tF|F 2100w_q~Hyfs\\cAiB[n@ 2100yrq~Hwhu\\bOn|@ArA 2100yrq~Hwhu\\aBwMiK_m@ 2100ebr~Hoew\\kEyT 2101w}s~Hm~y\\}@}E',
  '1102{_s~Hisb]|FA 3103enq~Hiyx\\pBfIdDxS 1104{_u~Hqv}\\`Ckh@`Duf@ 1104wvt~Hsg`]tFql@ 1104e~s~Hssb]kGdHoGfT 1104szs~Hitb]iDdBiDzDiDhIoCvJ 3105oaw~Hagy\\fQbK 2106eqr~Hgb~\\oF{EGi@ 2107}xr~Hmj~\\eDzN[B',
  '2107ghr~Hou_]{AnByLpf@ 2108__s~Hmz}\\sFsF]H 2109skr~Hi{r\\MyMeAmFe@mNx@yD 2110svo~Hq`_]iE}E 2111aio~Hsq_]O}@PkB 1111kgo~H}x_]CxBq@nB 2111kgo~H}x_]s@~@ 2112slu~Hi_{\\dBcClDkI 2112c{t~Hou{\\t@sCm@sOl@uB',
  '2112myt~Hmn|\\fBcB 2112evt~Hqq|\\`AyAnCq@|LcX 2112uat~Hao}\\{LtV{CjAaAjAH`@ 2112uat~Hao}\\dAoClCkNZN 2112ezs~Hmb~\\sCvM{ArC 2112qys~Hye~\\SjB 2112{vs~Hi~~\\jAxCJpB}AjIoAvD 3113mht~Hkvx\\`@~@pk@xBjC}A~DeJ',
  '3113mht~Hkvx\\]q@sBQkWaU}IkG 3113cpt~Hmwx\\rAbAjDXI{@ 3113cpt~Hmwx\\sU{SQZ 3113mpr~Hu~x\\mIzIcl@_CMl@ 3113mpr~Hu~x\\AiAlLcSf@A 3113yar~Heuy\\Rl@kJlP{BrB 3113yar~Heuy\\`@BbB}U]O 3113ipu~H}vy\\Mn@lH~H',
  '3113m{q~H}g{\\j@E@x@qB`Y_@G 3113m{q~H}g{\\u@{P_@F 2114wdt~H}oy\\UpCoAdDQ~B 2114yct~Hi{y\\]jJ 2114yct~Hi{y\\N}B 4114gct~Hqdz\\AhD 4115m~r~Hgwz\\pAG 4115{{r~Howz\\pB}L 3116qfr~Hmf{\\k@Z_EW',
  '3116m{q~H}g{\\wCz@kEK 3116m{q~H}g{\\oHC 4117mwr~H{p{\\[_@?lK 1118erq~Hsu}\\cExB 1118erq~Hsu}\\hCsA 2119qbp~Heox\\y@aB 2120q`p~Hujy\\SnLeB|I 2121eqr~Hgb~\\dEaAlEx@vFmC 4122ois~Hwmz\\fBk@xFcG',
  '4122ois~Hwmz\\oJiCiJu@ 2123wzs~Hc~v\\iAuI 2123mht~Hkvx\\hIzj@`@t@ 2124i|p~Hok}\\iDeS 2124saq~Hu_~\\{Fg^ 3125{fp~H_~z\\uFnDgEa[bGgE 2125{fp~H_~z\\yDy[ 2126ixq~Hyq}\\zBhOrClY 2126y|q~H}f~\\nCbT',
  '2126ghr~Hou_]\\?d@xAhHvj@ 2126igr~H{v_]z@|BrG~j@ 2126s}r~Hm}`]f@R`B|E~P~] 2127ohp~H_~_]|FuH 3128ygs~Huuy\\gZiEWT 3128yct~Hi{y\\A~AxCx@`VlC`Ac@~FyI 3128qfu~H}yz\\tCpExTxV~FdBF}A 3128qfu~H}yz\\uAw@',
  '3128giu~Hu{z\\kBsB 2129uxv~H_lx\\{K~H 3129wuv~Hsux\\}ArH 3130yar~Heuy\\tGvF 4131ohs~Ha|y\\Lg@f@XeAkJ 4131_is~H{gz\\O{D 3132ohs~Ha|y\\EfAs@BmRwC 2132w}s~Hm~y\\qDY 3132q}t~Hm}z\\rGvL`HhJpGbD',
  '1133qhr~Hi{w\\Ec@xAmClFwG~AmF 1133o{q~Haqx\\kApFuIdM 1133o{q~Haqx\\XmIzGmQ 1133_hq~Hm{y\\yHnL 1133_hq~Hm{y\\xAcI 1133eeq~Hqez\\dB}n@k@aE 1133aiq~Hqx|\\tD~[ 2134iro~Hwgy\\xFnP 2135{ku~Hyo`]_@{H~G{s@',
  '2136yhq~Hczr\\xAx@Va@@uA 2136yhq~Hczr\\D{Ap@i@ 2136eeq~Ha|r\\{@gA 2137eeq~Ha|r\\@gBjAiH 2137wbq~Hshs\\oBxHYN 2138{ku~Hyo`]pBI 2139amt~Hatv\\aC~N 2139mit~Hscw\\yAfK 2140yav~Hspw\\vEqK 3141mwr~H{p{\\jEk@',
  '3141whr~Hmu{\\iGdB 3141c~q~Hqy{\\sIbC 3141gwq~Hi|{\\{EvA 2142g~o~Hweu\\x@nE 1143mis~Hkb}\\vBpH 1143mis~Hkb}\\|BnGpA`B 1143mis~Hkb}\\uEuP 2143ers~Hyx}\\LlAr@hA 2144gtq~Hmow\\xMyI 2144wxp~H_cx\\uKvG',
  '2144wxp~H_cx\\dOwI~BeBDi@ 2145_tu~Holv\\uBh@ 2146mov~Hqav\\hGoB 2146uwu~Hekv\\mNbE 2146ugu~Hqwv\\sAbGy[jI 2146ugu~Hqwv\\yArFoHlB 2147yav~Hspw\\sFbKuEV 2148spp~Hyg|\\rKwHrUkG 3149q~q~Holz\\_HgB',
  '3149qgr~Hwoz\\cBa@ 3149ujr~Hypz\\kD{@ 3149yrr~Hssz\\vA\\ 3149{{r~Howz\\r@v@lFbA 2150_zr~Hqi|\\qFgHk@_C 1151g_r~H{m}\\|E}B 1152g_r~H{m}\\kY`O 2153i|p~Hok}\\dAh@ 2154kcq~Hq{{\\cDJqDzA',
  '1155gwv~Harz\\fFgB~G|@jD_A 1155sav~Hkuz\\gEd@eFaA{LxD 2156mht~Hkvx\\AyJ 2157uxv~H_lx\\~Di@ 4157urv~Himx\\Wb@gDD 3158uau~Hkkx\\sDa_@ 2159qkq~Hqdz\\~BmA 2159qkq~Hqdz\\l@eB 2159eeq~Hqez\\Ig@aAE',
  '2159qgq~H_gz\\qAW 2159}kq~Hwjz\\x@~A 3160cyq~Hmmy\\f@h@kHnQ 3160ynq~Hggz\\m@|G{FhO_@P 2160ynq~Hggz\\z@ca@c@}M 1161saq~Hu_~\\gKlF 1161saq~Hu_~\\zb@wSbFcK 2161aio~Hsq_]yCnCwGpK 1161_io~H}v_]o@dCoFzHsChG',
  '2162oxq~Hyhb]M`KzFp] 2163{ot~Hyvt\\qBXiFaAuPvEcO~YUdBBxG 2163{ot~Hyvt\\`NyBfKI 2164meq~Hgzw\\hQz`A 2165gjs~Hw``]wEpR 1166sur~Huga]iAuj@ 2167sur~Huga]yE`Ie@D 2168exo~Hgxr\\JuHcCyM 3169kcw~Hobz\\f@fYRd@',
  '2170qkq~Hqdz\\}@Pi@gB 2170ynq~Hggz\\r@iBf@E 1170aiq~Hqx|\\uAmL 1170wkq~H_f}\\QkCuCkIe@[ 1170ktq~Hce~\\l@n@^bBGzI 1170efr~H{l`]|@w@C{@_@s@}@L',
].join(' ').split(' ');

/** Reads an encoded path (five decimals, latitude first), as most route services send it. */
export function decodePath(text: string): readonly LngLat[] {
  const path: LngLat[] = [];
  const at = [0, 0];
  let index = 0;
  while (index < text.length) {
    for (const axis of [0, 1]) {
      let [bits, shift, code] = [0, 0, 32];
      while (code >= 32) {
        code = text.charCodeAt(index++) - 63;
        bits |= (code & 31) << shift;
        shift += 5;
      }
      at[axis] += bits & 1 ? ~(bits >> 1) : bits >> 1;
    }
    path.push([at[1] / 1e5, at[0] / 1e5]);
  }
  return path;
}

export const STREETS: readonly Street[] = LINES.map((line) => {
  const path = decodePath(line.slice(4));
  return { kind: Number(line[0]), name: NAMES[Number(line.slice(1, 4))], path, metres: pathLength(path) };
});
