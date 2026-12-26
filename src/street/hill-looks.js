// WHAT THE REAL HOUSES OF THE HILL LOOK LIKE, from the tower down to 16th Avenue. Made by tools/bake-hill.mjs from the rows of data/fronts.json that say "upper": run the tool again after a change. (Neither is in the public repository: change a row by hand there.)
// One row a lot: its number in upper.bin, stories, then letters for roof, bay, windows, garage, way in and the side of the bay or the wider window, the bits of the extras, then the colors of wall, trim, base, garage door, house door, roof, bay, side walls, panels between the windows, steps (base 36, - = not known)
// The words are those of looks.js, so that real.js and fronts.js can build from them too; `six`, `pairs` and `halves` (a wide window over each garage door, one half of the front a step forward) are the hill's own.
export const ROOFS = ['', 'flat', 'cornice', 'tiles', 'gable', 'mansard', 'battlement', 'stepped', 'curved', 'horn', 'peak', 'twin', 'hip'], BAYS = ['', 'none', 'box', 'round', 'angled'], PANES = ['', 'wide', 'two', 'three', 'arch', 'arches', 'grid', 'ribbon', 'six', 'pairs', 'halves'], GATES = ['', 'one', 'two', 'double', 'arched', 'none'], WAYS = ['', 'left', 'right', 'tunnel left', 'tunnel right', 'tunnel middle', 'door left', 'door right'], SIDES = ['', 'left', 'right'];
export const EXTRAS = ['balcony', 'shutters', 'flowers', 'porthole', 'tiled', 'brick', 'stone', 'timber', 'awning', 'palm', 'vine', 'turret', 'bands', 'panes', 'escape', 'small gable', 'wide gable', 'stripes', 'diamonds', 'chess', 'rails', 'boards', 'porch', 'half round', 'hedge', 'dormer'];
const ROWS = `4 3 c11150 1 7r7pi 9mwhh - 3ofgj 29sfu 65bb7
5 1 c10150 9zldu 94k4h 29t18 - 8jemo 3g0ub 66p35
6 3 c11150 1 8jf16 9mwhh - 3ekhq 29sfu 6dqio
d 2 111150 9zlds 566xk 9mwon - 9eg36 21cu6
g 3 511120 0 5vdrt 3wuv6 - 3n0ap 26wiy 6kpz4
h 3 c11520 1 8cale 9lgpr - - 3em2m 6avsu
i 3 111520 0 8j7w4 770x2 - - 770x2 - - - - 7bekl
k 3 511150 18y68 6gio5 3wuv6 - 3d5bw 26wiy 6kpz4
r 4 411120 1 7vgeh 9io6p - 8i09i 29sfu 616e5
v 3 411210 1ekg 62krc 9funi - 9a7l7 29sfu 5d7ke
x 3 c11210 0 5udo6 9pqm1 - 9egoh 2732g 6c9z2
11 3 542110 0 7bq9z 9mwoo - 6i4dw 2b805 6kpz4
13 2 c11110 2 9a66v 9siy6 - 3hg7e 2tgl1 66npa
15 2 416111 vls 57lwi 9lhx3 - 321k7 1yjid 5yduq
18 3 511250 1 685n1 98rmn - 4409k 28chb 6jbls
19 2 111120 0 7bt23 9pqey - 3225g 9iol2
1b 2 112110 0 5hhv0 9k35i - 3x37o 25m4s 6kpz4 - - - 6uk5f
1d 2 419550 2hwcg 7ofk9 9mwol - - 29tfk 5oja4
1e 3 411110 1 6faud 9fuun - 7vgsp 29tfg 566qb
1f 3 111110 0 6b3rh 9obga - 6w9nf 2xtgy
1i 3 123110 0 89kgr 9mwoo - 6i46p 2b805
1j 3 111250 0 7od5u 29t1e - 1zxoa 1zxoa
1l 3 111110 0 7vflw 9mwaa - 9a7l7 63nto - - - - 6uk5f
1m 3 110120 0 6vxxd 9siyc - 5k808 2ql9r - - 7zqw6
1n 2 416150 522v4 65hvu 9sjr0 - 94lbm 9fv1x 6mca7 - - - 6uk5f
1o 2 112110 1 5iw0z 9fuur - 2z80u 1x4jh - - 7n2lb
1x 3 c11520 0 6fan4 9k35c - - 2wdvs 5g13o
21 2 113200 0 6yxt3 9mw37 - 6f6vu
2a 3 120550 9zlds 6kv4l 9mvvw - - 2uwxo
2b 2 110500 0 83wlu 9k2yc
2i 3 111120 0 8krzz 9oanb - 98rmf 2ti60
2j 2 516140 6bk 90c86 9sjju - 5k8sw 1zxh6 658xq
2k 3 c11110 mh34 94l4h 9sjr0 - 9a7l8 21c8r 5lo60
2n 2 416440 6bk 6dwaj 9pq0q - 21c8t 21c8t 7070k
2o 2 416140 vls 86q4v 9sjjs - 3ssq0 1zxh6 75thh
2t 3 411150 1 94l4e 1uaeu - 29su8 1uaeu 5zs7w
2w 3 c11250 2 8nkxf 9oa8z - 90a84 3em2m 6jb7k
38 2 322500 0 8p3os 9sjqz - - - 71l6s
3b 2 c41500 0 5d8r3 9fung - - - 66ooy
3i 2 111110 0 94kbo 9sjjr - 7vfeo 2wc3o
3j 3 141120 0 567j1 9mwhg - 9zldr 25lxm
3k 2 512240 2 8p1p4 9pptg - 9a76u 2tgl3 6hxmq
3l 3 111120 0 5eobt 9k2ya - 3q16k 25lxm
3m 2 411430 0 9fu97 9ty47 - 3iwyk 1ua0i 75thh
3n 3 812520 2ilmo 65d3k 2uwxr - - 28cog
3o 3 411520 517cw 8ywnp 2s20k - - 2s20k 6qcua
3v 2 310550 9zlds 87vs0 9sicw - - 4kr47 6uk5f
40 3 c11520 jz6rk 57kwf 9inzj - - 1vpdj 5af7y
44 3 140550 0 76470 9pq7r - - 2xt1s
46 2 111500 0 7lku7 9mwhg
4f 3 426110 6bk 5wzw8 9pq7u - 57may 2nxp9 5k9eh
4h 3 832150 0 8i09q 9mwhj - 78vr4 2guh2 5emc4
4i 3 411110 0 8gmp8 9sjjv - 7pujg 2z78e 5ae8h
4j 2 112150 0 5bt77 9a7l7 - 2i9u1 21cfv
4k 3 122120 0 70ecj 1dcti 56555 1dcti 1dcti
4l 3 142120 0 97cgq 9siya - 8gjph 2tgl3
4m 3 c17520 0 83xea 9mwol - - 29su4 5wyou
4n 3 521120 0 814v5 9sjqz - 7aci7 2b805 5ae1c - - - 7h2fb
4o 4 111110 1 6xm0i 9io6p - 5zrto 29sfw
4p 3 511110 0 934yi 9sj5c - 7u01h 2uwxp 6kpz4
4q 3 129110 0 7vflr 9insa - 9a76s 29s1g 7mwma - 8f4j2
4s 3 412120 0 8rtfp 9lgx1 - 5bqlw 28cod 6ktxo
4w 2 417520 0 9a7e0 9sjjr - - 2wc3o 5ydno
52 2 c13550 0 616ky 9fuga - - 2guuy 5g1ar
53 3 427510 18y68 5srlu 9mwhg - - 6j4o1 6qcua
54 3 315120 0 7jyby 9imla - 3wvnm 2qm27 7070k - - 6jb0f
57 3 137550 6bk 89jgr 4nql8 - - 2thko
5e 2 412510 0 90bmj 9sjck - - 2wc3o 5n2qc
5i 2 441520 0 7vgll 9mwhg - - 2wcp6 5zs0t
5j 3 411520 0 68712 94jxb - - 29s1g 685ft
5k 2 441520 2hwcg 5x2n8 9pq7q - - 2xu8g 5d6yv
5l 3 411520 0 5ra17 9fu96 - - 29s1g 6oz2c
5m 3 442521 2hwcg 8qh9d 9pq0n - - 29sfw 53clp
5n 4 411110 0 813ny 9pq0m - 6mbvs 29sfw 5zs7w
5o 3 111111 2hzi8 78l8m 9ppmb - 94jxf 4hw02
5p 2 c17120 0 761ey 9d0is - 5d665 29s1g 6jfrh
5q 3 111120 0 9efos 1ua0i - 8w3xd 1ua0i
5u 2 c11500 0 8dqkg 9inl1 - - - 58znz
5w 3 541250 1ekg 6z4rd 9pq7t - 94liq 2e24u 5lo60
68 3 515510 2hwcg 5lq58 9inzi - - 1zy2i 58zo1
6d 2 511500 0 89k9i 9obg7 - - - 54rke
6j 3 126250 6bk 7yaje 9pq7u - 8rtto 4nm1a
6l 3 831550 0 4uzdl 9lhpu - - 1uczn
6m 3 820250 0 87xye 9sir6 - 9ftnq 28ca9 - - - 6xeh2
6v 3 c15120 0 7y5jp 9ft20 - 98s7z 3brjs 6xeo6
6w 3 522220 0 65fa2 9k35d - 5ka6j 3d5bv 94kpy
6y 2 c12110 0 8f2jf 9r3s5 - 9efac 3bsxk 5aefk
75 3 111150 9zlds 9blrb 9sjcm - 8w3bu 2wc3o
78 2 141150 9zleo 4s7fk 9k35e - 8ma5g 1yma4
7d 3 c12120 0 66wul 9pq7v - 8xjw2 2qrms 5d8d3
7e 3 131112 1 613lz 9lh4e - 2uw58 1zwha
7g 2 512130 0 6uk5f 98r17 - 2tfzr 1ygiz 5hdhi
7h 3 c11120 0 5zrtu 9mwhh - 9a7l9 1zxoa 5rbtp
7i 2 c12140 0 6nrg2 9fuuq - 45ies 29t1c 5pwux
7j 2 112140 0 89knu 9mwon - 5k9zs 29t1c
7k 2 117550 74 8i09h 9k2ya - - 3kcpz - - - 5wzot
7l 2 412140 0 77j64 9k3cn - 3rfjm 21cu6 5iv88
7r 3 c11110 k0lc0 75wue 9h7mi - 2thdj 2qn1r 69hfj
7s 3 131250 1 7tyg6 9ef35 - 6xj0t 2thyw
85 4 519550 0 82k0p 9fv1u - - 2jplc 63uyo 53dzy
8b 4 519550 0 6z2d8 9fv1u - - 2jplc 63uyo 53dzy
8c 4 111250 0 8843j 2uwxt - 7k4h2 29s1g 6ca68
8d 4 519550 0 7ogcv 9fv1u - - 2jplc 63uyo 53dzy
8f 4 519550 0 7acp1 9fv1u - - 2jplc 63uyo 53dzy
8g 5 c11250 0 98rf5 2uwxt - 70dqy 29s1g 6ca68
8h 4 519550 0 82k0p 9fv1u - - 2jplc 63uyo 53dzy
8i 4 513251 0 8t7st 9k2jw 6t5z6 5ismz 29sfw 57ki5
8j 4 513251 0 7of69 9k2jw 6t5z6 3pzsb 29sfw 57ki5
8k 4 519550 0 6z2d8 9fv1u - - 2jplc 63uyo 53dzy
8l 4 513251 1 8oypl 9k2jw 6t5z6 86kre 29sfw 57ki5
8m 4 519550 0 7ogcv 9fv1u - - 2jplc 63uyo 53dzy
8n 4 513251 0 86n5a 9k2jw 6t5z6 7mufm 29sfw 6vzwj
8o 4 113210 0 6yys5 9k2ju - 7haca 2uwxm - - - 613lu
8p 4 513251 0 8ru8a 9k2jw 6t5z6 5itfn 29sfw 57ki5
8q 4 118250 2t4w 7ocdg 9k2ju - 6xjtb 2uwxm - - - 613lu
8r 4 513251 co0 8dpz1 9k2jw 6t5z6 5itfn 29sfw 57ki5
8s 2 111250 b8jk 4s4nx 9a6dz - 66wn4 29v12 - - - 98rtl
8t 2 111250 b8jk 59298 9a6dz - 5pz8y 29v12 - - - 98rtl
8u 2 c13110 0 9a5so 9pp7w - 94j4n 3k8jl 7ptxo - 70adi 7lg2r
8v 2 111250 5m9s 5pt2m 9efa9 - 6t9pz 2ckkp
8w 2 c11110 0 98t0t 9mwon - 90cmg 2tkre 62mcj
8x 2 111250 5m9s 69jll 9efa9 - 6axym 2ckkp
8y 2 c11110 9zlds 5hj94 9k3co - 8xjou 2pcv2 62mck
91 2 111250 0 69gu1 8t96y - 8doz5 2s20k - - - 8rumk
95 2 111250 0 6w0hx 8t96y - 7r4x0 2s20k - - - 8rumk
96 2 111250 mh34 89j2g 29sfw - 82h8j 2wcas
97 2 111250 mh34 89j2g 29sfw - 82h8j 2wcas 6jhjv
98 2 41a200 0 8rv7y 9lhbe - 8qg9b 2uxq9 5af7z
99 2 41a200 0 82jtu 9k3co - 8noq2 2tkrc 5hh1z
9h 2 c11200 1 8p3ae 9k3cm - 8nobn 2xsur 640pq
9r 3 111200 18y69 934rc 9lhbg - 8nmq7 2uxq8 6xjmg
a1 3 111200 1 8uq5n 9lhx4 - 8i12a 2xs2b 6rvkg
a6 3 111200 0 814nu 9bmyb - 89l27 2tkrc 7pu4v
a8 3 411200 0 8cedm 9fv1m - 8kukx 2qqm9 5emq9
ac 3 411200 0 6z4yh 9ha7t - 86spz 2mjiw 5r88w
ad 2 41a200 0 82jf2 9k3cj - 8kuzf 2s5ze 5k8eh
ae 2 c1a200 0 8b0t3 9k3qs - 8qj1d 2s6rw 57lhn
ag 3 413200 0 5vlwv 9k3co - 7wwk9 270w8 57lht
ah 2 c11200 0 7aevn 9k3jr - 8jheu 2tm54 5zs0o
ai 3 113200 0 9bmr7 9sjju - 90cmj 2qq18 57kwe
aj 2 41a200 0 7ejsl 9eg2y - 813ut 2qq81 5yaoa
ak 3 413200 0 8glw4 9lhwz - 8m8yh 2qq16 5bt75
al 2 c1a200 0 8glhp 9lhpr - 8qgus 2uxbz 5u1s3
am 3 113200 1 8yx94 9mwa8 - 8nnbl 2wcoy 5ae1a
an 2 411200 0 98t82 9sjju - 8xj3e 21c8r 5bslv
ap 2 41a200 0 8cds9 9lhwx - 8qhg6 2wdab 6i0sr
aq 2 c1a200 9zlds 9bmr4 9pq0n - 94kx6 2wdhs 5vjx3
ar 2 c1a200 0 8i127 9k35h - 8rw84 2wdhs 640wu
at 2 41a200 0 8c9f4 9h7ml - 8qda4 3itdp 6gjnq
au 2 c1a200 0 8qhuy 9lhx4 - 8xjak 2xs2d 5sq6z
aw 2 41a200 0 75thh 9bjdd - 7zdl1 3eiib 6w138
ay 2 c1a200 0 7pv4e 9h9tf - 8gmvx 2s5zi 5pvvd
az 2 c1a200 0 83z6t 9k3ju - 8rx0t 2uzq4 6hytj
b1 2 41a200 0 7hdj5 9k35f - 9eghc 2wdho 7fxdq
b3 2 41a202 pa8 7n3dg 9k3qv - 8maxy 2s76b 6nlaj
b4 2 41a201 pa8 83zym 9lib7 - 8qj1a 2s763 6b1qy
b5 2 41a201 pa8 7vgzz 9mwon - 9libd 2wdhs 6yv0q
b7 2 c1a200 0 8p3hq 9obga - 8w4xb 2xsgn 6gjuw
b9 2 c1a200 1 7g1cq 9k3jt - 8majv 2tl5k 6dv33
bb 2 c1a200 0 8xjvu 9mwvs - 8xjhk 2xsur 7bqh0
be 2 c11200 0 7d0uw 9bkrb - 7ty1r 3vgam 65cb1
bg 2 41a200 0 594t2 89mty - 5ervc 2011c 66rgp
bi 2 41a200 1 94jiu 9ppte - 94jx7 2wdhs 5ydun
bj 2 c11200 1 8rumk 3it6l - 82gu3 3it6l 6kryf
bl 2 411200 0 7yaiv 9h9m6 - 89k98 2wdvu 6i3kv
bm 2 c1a200 0 57mb0 9k3cq - 9eh33 2xto8 6i0lr
bo 2 c1a200 0 5okou 9k3co - 8p3hp 2qrmq 5u4r6
br 2 41a200 0 8dr60 9oaum - 9r46i 2wdho 5sqzf
bu 2 c11200 1 935jp 9mwhc - 8yx91 2wdhs 5bu6y
c0 2 111100 18y68 7vdm3 1onqp 9fugc 98smf 1onqp 5ydnh
c2 2 c11200 0 8m3ed 9edi3 - 8w05g 3zpe1 5wyor
c3 2 c1a200 0 8ce6z 9lhx1 - 8qhgi 2wdhs 89k2f
c4 2 119200 9zlds 7k9n0 9li44 - 8duca 2iati 6azda
c5 2 111100 0 7zr3a 9k3co - 8nox7 30msg 6tbxa
c6 2 c1a200 0 83vt2 9h90r - 8jefl 2uwxt 63xqn
c7 2 c1a200 0 7so9s 9k3cp - 8qi26 2xt9i 5px22
c8 2 11a200 0 7aeap 63plu - 8npbk 4m6vd 82guc
c9 2 11a200 0 8kq7w 58tpf - 8xfwq 3zpl3 8jf8g
ca 2 51a200 0 7smny 9io6k - 9lhwr 2wdw0 5u5r7
cb 2 c1a201 pa8 86sph 9li44 - 8xk9y 2z978 5g23e
cc 2 c1a200 0 7r83r 9a7l6 - 8glp3 2wdhs 8hz2o
cd 2 c1a201 pa8 8w1qh 9in6r - 90afh 3itdp 6qe84
ce 2 111200 0 98smi 2tgs7 - 90btu 2tgs7 77bm0
cf 2 c1a200 0 7ln10 9iol1 - 8nopz 2tl5k 5wzh9
cg 2 c1a200 0 80zvo 9indv - 8nkxk 3hef0 6f3wi
ch 2 c1a200 0 8jems 9k2r3 - 8p1p3 2wdhu 5rc0m
ck 2 41a200 0 7d7m5 9k3ck - 8uqqw 2v23g 5wwwf
co 2 c1a200 0 65hhe 9iol3 - 8p3aj 2qrmq 5vjq7
cq 2 c1a200 0 8hznz 9oaun - 9zkky 33gi7 5kakr
cs 2 c1a200 0 94kbo 9mwa9 - 94kbo 3g1fq 5ycnn
cu 2 c1a200 0 7so9q 9h9tj - 8upyk 2uzj0 5aeu0
cw 2 41a200 0 98stm 9mwhg - 95zag 2wdhu 5u55o
cy 2 111200 0 8kssr 29sfu - 8f5qf 2uw56 6m7pf
d0 2 411200 0 9eg35 1vpdj - 94kq2 1vpdj 5vjxb
d2 2 c1a200 0 90atv 9inl3 - 8yw9f 3elha 6qdfl
d5 2 41a200 0 9d1bi 9mwhg - 9a7l6 2wdhu 5px9c
d6 2 11a200 0 8w3xc 9k35h - 95zae 415ql 7poyp
d8 2 131100 0 9efoq 9mwa9 - 935cw 3elha 8f559
df 2 c1a200 0 7vh00 9fung - 8jfff 2wdhu 5d85z
dl 1 c11200 0 94jxa 9h90o - 7zqvx 4uxlb 6tio8
dr 2 c1a200 6bk 8m65x 9h8m8 - 8jdff 3elha 71nd3
e6 2 111500 0 9a5lk 9lgq0 - - 3hgei 5g23f`;
const color = s => s === undefined || s === '-' ? null : parseInt(s, 36), read = text => { const L = new Map(); for (const line of text.split('\n')) { if (!line) continue; const [q, stories, words, bits, wall, trim, base, gate, door, roofC, bayC, sideC, panelC, stepC] = line.split(' '), w = k => parseInt(words[k], 36), b = parseInt(bits, 36); L.set(parseInt(q, 36), {stories: +stories, roof: ROOFS[w(0)], bay: BAYS[w(1)], windows: PANES[w(2)], garage: GATES[w(3)], stairs: WAYS[w(4)], main: SIDES[w(5)], extra: EXTRAS.filter((_, i) => b >> i & 1), wall: color(wall), trim: color(trim), base: color(base), gate: color(gate), door: color(door), roofC: color(roofC), bayC: color(bayC), topC: null, sideC: color(sideC), panelC: color(panelC), stepC: color(stepC)}); } return L; };
/** lot number in upper.bin -> look */
export const HILL = read(ROWS);
