// WHAT THE REAL FRONTS LOOK LIKE, for the lots along the ride. Noted by eye, house by house, in a table (data/fronts.json) from which tools/bake-fronts.mjs makes these rows. Both are not in the public repository: change a row by hand there.
// One row a lot: its number in street.bin, stories, then letters for roof, bay, windows, garage, stairs, the side on which the bay or the wider window sits and how many bays there are, the bits of the extras, then the colors of wall, trim, base, garage door, house door, roof, bay, top floor, side walls, tile hood, steps, shutters and the right half of a front in two colors (base 36, - = not known)
export const ROOFS = ['', 'flat', 'cornice', 'tiles', 'gable', 'mansard', 'battlement', 'stepped', 'curved', 'horn', 'peak', 'twin', 'hip'], BAYS = ['', 'none', 'box', 'round', 'angled'], PANES = ['', 'wide', 'two', 'three', 'arch', 'arches', 'grid', 'ribbon'], GATES = ['', 'one', 'two', 'double', 'arched', 'none'], WAYS = ['', 'left', 'right', 'tunnel left', 'tunnel right', 'tunnel middle', 'door left', 'door right', 'door middle', 'stair', 'tunnel', 'door'], EXTRAS = ['balcony', 'shutters', 'flowers', 'porthole', 'tiled', 'brick', 'stone', 'timber', 'awning', 'palm', 'vine', 'mural', 'turret', 'bands', 'wide gable', 'panes', 'escape', 'small gable', 'hood', 'tile edge', 'bushes', 'hedge', 'pointed', 'two peaks'], SIDES = ['', 'left', 'right'];
const ROWS = `5b 3 4111100 w 8b17a 9r56g - 9eghb 57b6a 5kado
5q 4 1112500 0 8gkhw 9lh48 - 8hznx 2uxbx
4sw 2 3311101 0 930s2 9pp0n - 8au93 3ekou 4m6o9 - - - - - - 8exz3
4td 2 1431101 5mao 95sc7 9sijy - 4kr45 3ekou - - - - 78f2y
4tc 2 1401101 5m9s 5hcaf 9mvvz - 90bfi 2uvy4 - - - - 78f2y
4t8 2 4111200 2 9h8to 4bgze - 4bgze 29tfm 7d2gb
4tq 2 8301101 0 9a3lv 9r3sa - 7va1k 3elha
4tu 2 1401101 5n28 92zec 9r3sd - 1u90q 3ekou - - - - 78f2y
4u4 2 8301101 0 9k2cu 9ty48 - 734pf 3g0ud 6ndr7
4uk 2 1301101 5m9s 6yxs2 9lgx1 - 7mw7q 3em2m - - - - 78f2y
4ui 2 3311101 g 9h8tm 9sjcm - 6rp0r 3ekou 701nr
4ub 2 1401101 8 37p0p 9mwaa - 9efot 25lxm
4uf 2 1431101 0 9efot 9sjjs - 8hzo2 3g0ud
4uj 2 8311101 0 9k2k0 9ty48 - 8hz9q 3g0ud
4u5 2 3301101 0 9a76w 9r4l1 - 82gn5 3g0ud 701nr
4u1 2 1411101 0 7puim 9lhpr - 7wrsa 2wdvs
4tw 2 5171100 0 3n4ge 9insa - 441nc 28dgx 4xo5c
4u2 2 c111200 w 8az0h 9oauk - 8ozwk 3g0ub 5v9lr
4ur 2 c131200 4zsp0 8hxw3 9mvw0 - 89ia0 43zo9 5odwz
4ud 3 c161100 0 3ahrt 9lhbi - 7ppjz 2guvr 489ry
4uv 2 4221121 0 70byx 9lh4c - 6jfde 2uw58 57f4w
4uu 2 5221101 0 7sjam 9lgx7 - 77eed 2uwcd 4ma8o
4uw 2 c221901 0 7ydia 9obg6 - 89lgd 3lt2l 5a9uy
4 2 4161200 pb4 34uvz 9k35h - 2ia8c 4m6o9 4kua9
1w 2 c171200 mh34 7tzg2 9inl5 - 8gki1 2uwje 5d56h
2e 3 4161100 pa8 9d0q0 9ty47 - 90btr 3d5bu 7bazv
2v 2 4111500 w 9a76u 6s4pc - 9fugc 5bzxv 5k8ee - - - - 6536m
3f 2 c111100 4 8w3j2 9pptg - 9a76v 3g0ud 70d5l
3u 2 4161100 pa8 90bmu 9sjcq - 3kcpz 6536m 7n00c
8d 3 5422502 0 86siw 9mwhg - 9a7se 29sfy 5sg2h - - - - - - 5k9sj
9l 3 1112100 0 94hjo 9ppf6 - 9fu98 3hfey
9v 3 1411211 0 8dpyq 9bljx - 859d8 29sfw
ah 3 1461202 pa8 91psg 9ppm6 - 3ixr4 29sfw
cv 3 1462202 n6dc 77jkj 9ob92 - 9fuuq 2josv
ej 3 3451501 0 8w5bk 9r4s8 - 9fv1w 508cs 6ndr7
fy 2 4111400 b8jk 934ym 9ppma - 29sfx 28che 6ndr7
gh 2 1301201 0 7ty1r 9mvvt - 3hhld 2uwje
hx 3 4105500 0 9a7zl 9sjjt - - 3g0ud 6djz4
lp 3 3442501 1ekg0 8auuf 9lgio - 8qe2f 21cfw 6dj6n
mf 3 8361101 pa8 7zddz 9lgbr - 2uvcq 3bq60 66iqr
ne 2 3411501 0 94jx9 9ppm8 - 9a7l6 1zxoa 58r4o
p8 3 1412102 0 5zwsq 9mwhg - 9d1iq 21cfw
qw 3 1412102 0 5zwsq 9mwhg - 9d1iq 21cfw
ra 3 1411111 0 8qdgn 9oag5 - 9a6zl 2uwje
rn 3 5401502 0 6mca8 9mwhg - 90c86 29sfy 62bmq
tf 4 1335701 5m9s 908fu 9oa1x - - - 701nr - - - 78f2y
um 3 1105700 1s 7wqsp 9in6v 7791d
wt 3 4111110 0 9efhm 9sjcm - 9a7se 3ixr4 3bvq6
x0 3 c111100 1 6tfwy 9sjjt - 9fv1x 3q0e4 46ws7
xc 3 4111110 0 97d8p 9r4ky 8p3ot 9io6q 45i0g 33fbs
xt 4 1122500 cnb5 8au93 9lgbl - 66qh4 3d6po
zo 3 1122700 6bk 94jix 9mvvw - 5kjwg
12r 2 1405503 5m9s 7lqs3 9sjqx - - 960vg - - - - 6vrdi
13x 2 1401101 0 7raav 9sjju - 3lrhq 2z78e - - - - - 5hh2c
145 2 1301201 0 89lub 9sjqw - 4s2nw 2wdvw - - - - - 6j4o1
154 2 3415101 5m9s 8uojd 9sj5c - - 3g0ud 6ndr7 - - - - - - 7wgot
17m 4 1112500 0 8dors 9h8th - 7txuk 2uxc1
197 2 4161100 bxts 6gm8g 9inl6 - 2wbwk 28coh 6ndr7
19t 2 4141400 0 9ef38 9sj5e - 2wbia 28che 6ndr7
1a0 2 3111100 0 9d0bn 9sj5e - 2wbwk 28che 6ndr7
1a9 2 4141200 bxts 9bkrb 9siy6 - 5isfv 28che 6ndr7
1an 3 1422102 0 94lbm 9sjqz - 9egac 2xs2d
1df 3 1422202 0 933rv 57b6d - 2uwch 28che
1ek 2 5411501 0 7hfq7 9pq0n - 8w4x8 2z7tq 5ziak
1gn 2 c211101 0 8w2qg 9mvvz - 7u01p 3hgst 5k8sw
1gy 2 4121200 0 95z3a 9ob1v - 29t1e 2wcp8 5emj4
1hw 3 3145700 2 9czx7 9r46j - - - 72v6x - - - - - 51zmd
1l7 2 1175500 0 98s0t 6j4o1 - - 6j4o1
1n4 2 8151200 0 8jf1i 9sjju - 6mbhw 2xrgz
1nd 2 4141200 b8jk 9a6ld 9sj5e - 3hh75 28che 6ndr7
1ng 3 4111200 b8jk 94ixc 9r46j - 2gth4 28che 6ndr7
1o2 2 8411401 5m9s 85fj0 9sjqw - 3kdi8 21e0s 6ndr7
1od 2 4161100 pa8 8krsw 9lh49 - 70dcq 2uwxp 3ep9c
1ol 2 4161100 bxts 95xw4 9siy6 - 2gth4 28che 6ndr7
1ox 2 c164100 pa8 8xghx 9oand - 2gth4 28che 60y1t
1re 2 3164700 pa8 8npih 9sjqz - 2guh0 - 72v6x
1st 3 5412501 18y68 8xcq3 9oa1z - 521eb 3ekou 4m6a1
1ud 2 4141200 0 69jer 9h8f9 - 2gta0 28che 6ndr7
1un 2 3141200 0 98r11 9r46l - 2gth4 28che 72v6x
1w7 2 3415701 0 9a5zp 9r4dp - - - 6ndr7
1z5 3 1111500 18y6g 9h90s 9sjjs - 8hzo0 29sfw
20v 2 5111100 0 858ks 9h8f5 - 5hd9x 2uwje 51oi9
215 2 8111300 5m9s 9inse 9sjjs - 45gti 29sfw 66iqr
21e 2 8111400 0 8axu6 9sjcm - 3iwk6 29sfw
21o 2 1301101 5m9s 8w54f 9sjqz - 7wvyv 2b805 - - - - 6ao2c
220 2 1301201 5m9s 83p1r 9oa1x - 2feb9 2s1tg - - - - 6ao2c
24a 3 1135700 0 9098d 9oa91
259 3 1401502 5m9s 9efai 9sjcn - 89jo3 29sfw - - - - 6vrdi
27p 2 1121400 0 3aicv 9mwhg - 9a7sg 1zy9y - - - 6thhy
280 2 3141400 0 6yx79 9h8f9 - 2uwxt 28che 72vs9
287 2 5121400 0 9d0q2 9sjjs - 8jf14 29sfw 6m3je
28j 2 5171400 0 8843l 9pptc - 2wd38 1zx2n 6kmzr
2ax 3 1375703 0 8gki4 9mvvy - - - - 90b8a
2cz 3 1435502 5m9s 903p3 9sir8 7zb0l - 4m5oq - - - - 6ao2c
2du 2 3141300 0 881wu 9imzl - 4p2s2 26xbe 72v6x
2e3 2 3161400 pa8 8hz2h 9mvvw - 1zwhb 1zwhb 72v6x
2gd 2 3145500 mh34 9a1mu 9txis - - 5a8a2 72v6x
2ha 2 1405502 5m9s 8umrw 9sir4 - - 5bpma - - - - 7b97f
2js 2 1301201 s3cw 7qsfi 9r3sd - 2qlv3 2qlv3 - - - - 6ao2c
2k1 2 1301201 5m9s 54wpj 9pqeu - 21e0q 21e0q - - - - 6vs61
2kb 2 8364201 pa8 8w3c6 9sjjv - 1u9te 29sfy
2n6 2 1405502 5m9s 7e8vt 9oa1z - - 3bqrb - - - - 6ao2c
2nl 2 3125700 18y74 8ht3c 9lgx3 - - - 5fqs4
2pt 2 8304101 g 9a76w 9pptg - 2fewq 28che 6hqov
2pz 2 1461201 pa8 3j8n8 9lhio - 29ys2 28che
2rl 2 3125500 18y68 95qre 9pp80 - - 7sgqd 6ndr7
2tr 2 c415701 2hwcg 6i17c 9inl7 - - - 58tph
2vu 2 4151320 0 9bkd0 9oagb - 2fews 28che 7jr73
2w3 2 4121120 pa8 8qd9y 9h8f6 - 8gkwg 51p3m 5hda2
2xu 2 3145200 0 9h8to 9ty47 - - 508cs 7gxv2
2zg 2 5115700 18y69 8c90v 9indz - - - 4xny1
325 2 3411101 mh34 960hi 9sjjs - 2ffwm 28che 70220
32a 2 8201202 0 8hxh4 9bkrb - 530wa 3d6po 6ndr7
32l 2 4211201 0 90aue 8lwa8 - 29s8s 28che 6ndr7
32v 2 3424101 0 8no46 9ppm8 - 29s8s 28che 70220
330 2 c434401 2nio0 98rmf 9ppf0 - 29s8s 28che 70220
35x 3 c425703 0 91lfi 9pp0s - - - 533v8
363 1 c115700 w 7zhc2 9bkra - - - 5332s
38z 2 c121200 4 62rbl 9mwa9 - 5hltv 1x5c0 54j12
392 2 4111200 mh34 7sn3d 9ob1w - 3ssxg 4dy8f 5fzwl - - - - 63nto
395 2 5121200 0 8t8lp 9h8f8 - 2wcau 28che 7tz1u - - - - 63nto
39i 2 c171200 2 9a5lh 9mvop - 2ff3u 26x4a 57bkl - - - - 63nto 36hju
39t 2 4111200 b8kg 3zvyh 9k2jy - 57f4w 2clzd 6ndr7
39y 2 c431401 2hwcg 95waj 9mvol - 29s8s 28che 3pxsm
3cf 2 5115500 0 91m0u 9oa96 - - 7sjal 2wcb3
3d4 3 1101100 0 8q84g 9imsj - 5lmyw 3g0ud
3g8 2 4431101 b8jo 77eec 9ftno - 1u9tc 28che 7jrlb
3gh 2 c111300 0 98r10 9mvop - 2b6t5 28che 5mu6y
3gu 2 4162310 pa8 5bue9 9inzi - 2xsgn 2b805 4ns6l
3id 2 c135100 0 95wpg 9oagc - - 49nbw 4w8ds
3k3 3 1101700 0 882wt 9ftno 614st 5isu8
3my 2 5132400 mh34 7sfix 9ftnp - 1zxa2 1zxa2 3bvbv
3n1 2 4211121 0 94ixc 29rn8 - 6gmn7 29rn8 4nssa
3nl 3 4131100 0 8jbft 9lgx3 - 8ull8 3d6po 58rix
3ol 2 1145700 w 655ka 9edwd
3s5 3 1302501 6bk 9eehw 9siyb - 8gipz 29sfy
3u2 2 4211421 0 9bkrd 9pp7w - 2b70d 28che 3buxm
3ub 2 5111100 0 78ju3 9oa96 - 5fywt 3bqk6 6ypgq
3w1 2 3215701 2t4w 9069l 9r3zj - - - 7ibfv
3z4 2 5215701 0 94jje 9ob1w - - - 3eony
40z 2 5124100 mh34 8aro9 9h7tp - 2b6ew 3bqk6 654ym - - - - 63nto
41b 2 c111400 2hwcg 5hhgi 9ppth - 3ls32 2ia8e 4z2pm
44e 2 1135700 0 4v3d4 9mwhg 2v2ws
454 2 5115700 0 9a2mj 9siyb - - - 2z6mu
47g 2 4131400 b8jk 90691 9r3dv - 2wbpf 28c31 70220
47s 2 c141200 2hwec 4v0eb 9ppth - 36b9g 28fo9 4kua9
49m 2 5135700 0 84xhc 9lgix - - - 4qhck
4b9 2 5115700 0 8qd2i 9oag7 - - - 2wci5
4dq 2 4131400 b8jk 7wnel 9mv34 - 28coi 28c31 701nr
4e1 2 4141400 pa8 91l8f 9r3sc - 29rg6 28c31 701nr
4ec 2 4131400 0 9ef3c 9ty47 - 29rnd 28c31 701nr
4eo 2 4131400 mh34 9a5ld 22v66 - 22v66 28c31 701nr
4ez 2 4131400 0 9zkd8 82cum - 3g11f 3brjs 701nr
4f7 2 4144400 0 8hoyi 9poff - 49nja 28c31 701nr
4hj 2 c121200 2t4w 8gjpj 9lh4c - 8p1au 3hh74 4xnqs
4i2 2 c125700 0 75ztn 9lh4a - - - 5cyfp
4kk 2 4111100 6 5yg91 9mwaa - 2mixk 2mixk 4ck1r - - - - - 507rm
4l0 2 c111200 0 8xbqv 9lgix - 2wb44 3d5bu 6j80z
4l8 2 c161400 pa8 7sk31 9indy - 8xi3f 29rn7 63wcb
4ll 2 1211401 0 978hu 9sir4 - 906uy 1zwhb
4m4 2 5121400 8 2e1jb 9mwaa - 9funj 1n8s1 1vp6f
4md 2 c111400 4zsow 8ghim 9lgx3 - 9ef38 1zwhb 3oi1a
4p2 2 5125700 0 8qcvt 9in6r - - - 5tz6w
4pn 2 1105700 0 8560e 9ftno
4pl 2 c135700 0 5amje 9k2jw - - - 60y1t
4r4 2 c161320 pa8 8vwz3 9mvhl - 8ghjg 2uvcq 69kec
4re 1 1115100 pa8 8ktlg 9lh4c - - 5n4is
4rl 2 1111410 n6dc 6ksjb 9ef37 - 2uwqm 2s27o
4rn 2 4111420 0 98r89 9ppf3 - 78ur2 2uw56 5d56g
4rr 2 4131320 w 94hjh 9mvhl - 2uwxt 2uw56 57a6r
4rt 2 4161420 pa8 8xham 9lgx4 - 2p9vh 29qul 3g0uc
4s8 2 c401201 2hwcg 98t80 9ob91 - 8cdeg 3hgei 563jp
4s9 2 4401411 0 6md2z 9h90q - 5lorh 2b7lu 5vae3
4sl 2 c121400 1 94hqq 9lh4c - 29rna 29rna 31z6a
4sn 3 1112120 6bk 7ekt2 9k2jy - 5loyq 1ualz
4sq 3 1112110 0 74jvd 9ftnp - 82gn7 3g18m
4uc 2 5105700 2t4w 8m1t5 9mvoq - - - 3iw63
4ut 2 1105700 0 9d0bn 9oani
4vd 1 c115700 18y68 8112s 9fu1x - - - 4npzv
4y0 3 4145500 35s 8cbli 9eeao 7o80r - 78pyx 54hu9
4y6 2 1121300 0 7wvdi 9mwhi - 3pzsd 2b7lv
4yw 3 5415211 0 9ef38 9oauo - - 1hlij 4uttb
4zi 2 3145500 5m9s 6z2s3 9mvvy - - 1n8s1 70293
53a 1 8105700 g 50luq 29sfw 1lyyl - 1n7s6 6x9wn
562 1 1105700 74 3yly6 5evug 5evug - 5evug
576 1 1105700 0 7tyu7 2uycx - - 5fzay
5am 3 1111500 1ekg 855lb 9inl3 - 4i1qk 28c30
5cl 2 1121200 0 8atnx 9lgx6 6t6r6 8jefp 28c30
5cy 2 8121210 0 49px3 9h97x - 3ep28 2b7lu
5e1 1 1105700 74 8m75y 3asuc 51m4t - 1n7s6 4hzkc
5hb 1 5105700 0 98rf9 25mjm - - 6ccjo 560ke
5k1 1 5111700 0 8gi40 45dfx - 1svuc 1vqyv 560ke
5kq 2 1111100 0 6uw9l 9fugc - 7vh02 3q06j
5li 1 1115700 0 7bki0 51qvk - - 51qvk
5ly 2 c121200 0 8ggj4 9k1yf - 94hxv 3zpe0 5ekqo
5nn 2 1122500 1s 5ya9y 9fu20 - 7vf0e 29rn8
5pc 3 1105700 0 7lea9 9k1yf
5rs 4 1422502 w 7jzph 94jxc 7frt3 7frt3 17pr4 - 8hzo2
5sl 4 1462502 pa8 7sgpm 9mvoq - 94j4u 17pr4 - 8hua5
5tf 3 1462502 pa8 7k048 9k25m - 90au3 560d8
5u2 4 1421102 2hwcg 9eew6 9oaup 51oi8 83uts 3d5bv 5k7t0 - - 3fwoq
5wa 2 3175700 35s 8m5kt 6djkw - - 17pr4 66jj7
5x2 2 1125700 74 2fpe9 9k2r0 2fpe9 - 7cxoc
5yh 3 1111100 0 7sm23 9fuga - 5ittt 29sfs
5z8 3 1211201 pa8 7ecud 9lgx5 - 1hl4a 26x4a
5zn 3 1211101 0 6hy0l 98r89 - 71rj7 26x4a
60k 3 1102100 0 68ezi 9mvvu 8yrhc 1n86k 9indx - - 8yu2j
61u 2 c305701 0 6s2bw 9k2jw 7pbvx - 17pr4 5fzi9
62l 2 4115200 0 2xsgn 9fugc - - 29sfw 31yz4
3m 2 c121400 0 7vg09 9mwhh - 6mbhl 29sfw 34uah
42 2 4162300 pa8 7lqru 9pqlz - 8b2l6 3kehs 57bkk
4v 2 1122400 0 89ivg 9k2k0 - 7mym4 29s1i
5y 3 1115700 6bs 94jxe 9sjcn
6d 4 1431102 0 5g2a4 9lhpu - 8i0ux 29t8c
6f 4 1431202 0 6az67 9lhip - 90c86 29rue
7k 4 1431202 0 8dtk9 9pq0n - 8p33e 2b7lv
87 4 1431102 0 28e2r 9mwaa - 1rgol 1omya
97 4 1431102 0 5zqfh 2gugy - 5k804 29s1i
9g 3 4212211 6bk 6kywy 9lhpv - 9a7zl 2cmrt 5n44k
9n 3 c211121 0 641ax 9k2y7 - 8xj36 29tmk 34vh5
br 2 5115700 mh34 8maxu 9obnb - - - 2s6dr
de 2 3412521 5m9s 9ega8 9sjjs - 9a86q 29t1e 6ndr7
fu 2 3131200 0 6qgln 9blcv - 440ns 28coh 6ndr7
g7 3 3421101 2 46yk4 9h9f2 - 9a7zi 21e0s 6ndr7
gj 3 3111100 5m9s 75wn4 1u97u - 2uwjh 1zwha 6ndr7
id 2 3441501 0 7zjy1 9mvw1 - 9a7sh 1ua7q 6ndr7
kx 3 8475702 1ekg0 90b16 9mvvz - - - 6dj6n
mq 2 4151100 b8jk 4cln9 9inzi - 3x2mc 2jp0c 66kbp
mu 2 4111100 b8jk 2e1jf 9insc - 21cfy 1oncj 66kbp
nf 1 1115700 0 94l4f 7pcha - - 3kcbo
ph 3 1415702 5m9s 4z2ba 9h90s - - - 6536m - - - 6ao2c
rf 3 1415211 0 3r9za 9k2cs - - 1zwha
rz 4 1102500 6bk 8qgv0 2guh0 - 7vg7f 2guh0
tv 4 1102500 0 8cfsd 2josv - 7wx5r 2josv
ur 3 7232201 0 8tbe4 9obg8 - 8xjag 2i9u0
wv 3 7232101 0 8qehb 9oagg - 8caf9 2uwci
x4 3 7232101 0 90des 9r4zb - 8noil 1zy2i
yo 2 3402502 0 94gqx 2uw58 - 9a76u 28che 72v6x
11p 2 3415101 5m9s 6i0lp 9inl6 - - 2uw56 70220
13q 3 3431101 mh34 5hg9t 9k2r4 - 3st4m 2cmrw 653z2
143 4 3461201 pa8 8xh2t 9oanb - 98sm6 2ux4s 6ndr7
14b 3 3431201 0 6kujk 9inla - 4rzhw 29r92 6ot44
16f 2 3255201 0 7tuok 94hxp - - 4f4n8 70220
17a 2 c115700 0 5hkn5 9mwhg - - - 2wcpa
192 2 8301201 5m9s 7zlix 9in6y - 7mwtt 28che 3n1vr
19u 2 1431101 0 8p3hn 9pq7t - 8w4x8 29sfy 4gk08
19z 2 4151400 b8jk 7im58 9h80z - 2wbia 28che 6ndr7
1ac 2 c431101 2hwcg 6gkge 9ftns - 3hg7j 9a6le 2wcpa
1aj 2 3161100 pa8 6yysh 9d04i - 44125 28coh 5ed05
1ap 2 c211301 0 8knnk 9pp0y - 855fa 29r1y 2guo6
1b3 2 4271101 mh6o 7vgeh 2wcp6 - 6mbvu 29sfw 45i0k
1di 3 7425502 0 83ysb 9mwvs - - 2xt91
1ef 2 3105700 0 8w5bk 9sjju - - - 72v6x
1gp 2 4111310 0 8jffg 9mwhg - 5em4u 29sfw 6ndr7
1h6 3 1371101 0 6i10c 1zxa2 - 5k6tg 3vebk
1hf 3 7401102 2 6qmdj 9sjju - 2l45w 25lxm
1ho 3 7401102 0 8nops 1zxoa - 9a86m 1zxoa
1hz 3 1161100 pa9 6ayz0 1u9ta - 2uwqp 1u9ey
1kh 3 1405502 0 5isg1 9a6zq - - 9a6zq
1mi 3 c215501 0 7o907 8w4x8 - - 2uw58 4xnqw
1nh 4 1321202 0 7y75g 9lgx7 - 45g0x 29rn8
1o1 4 4121100 1 568br 9mwhg - 3vo8w 2fhar 4je4u
1oa 2 c111100 0 5irgk 8w2je - 3hglu 29r92 3zpe1
1om 2 4111100 0 7vf7k 9insd - 5k806 2gtvf 4s1vi
1r7 2 1105700 18y68 2qs10 9mwhg
1sg 3 7412101 0 7vf7y 9mwhg - 2wd3k 29sfy - - - - - - - 2xrg3
1u8 2 8134200 5m9s 600y0 9sjqy - 2xu8p 2732k 6536m
1ue 2 c161100 2ilmo 7lgun 9lgpt - 2uwxp 2feb4 2wcpa
1up 3 3151200 0 5lls5 9inl8 - 2wbic 1zwhb 6536m
1v0 3 7422102 0 6t9by 9lgx1 - 8ywgj 2dzcd
1v7 3 7422102 0 66uv1 9pq0n - 8w4j0 2e1qo
1xv 3 7422102 0 6p9z5 9sjqy - 90dm3 2732k
1yr 2 1405703 5m9s 94kj0 9sjju - - - - - - - 6ao2c
210 2 4401201 b8jk 98smh 9sjjs - 3iwk8 29sfw 6536m
21b 2 5111400 0 95z3c 9sjjs - 2wcp8 29sfw 2guh0
247 2 3112500 5m9u 8dpyu 9indt - 8ywgh 28cod 6ndr7 - - - - - 45i0g
25o 2 c171500 6bo 5kbly 9pq0o - 9a7zo 2qr1e 4m6vd
27q 3 4161400 pa8 6aydo 9in6y - 8hz2l 28che 6ndr7
27z 2 c261401 pa8 9355n 9sjci - 2wcas 1zwvj 45hm8
28d 3 1412102 8 6p7t0 9pq7t - 3rfjo 2e24u
2b8 3 1412102 0 2cmdl 9mwhg - 9efw2 1on5f
2cl 2 1405703 5m9s 6ce4u 9d04i - - - - - - - 6ao2c
2dw 2 8301201 0 7ofki 9pq7t - 6nrnc 2b805 6536m
2e5 2 1301101 5m9s 4s59l 9pq7t - 445n8 29u8m - - - - 6ao2c
2g6 2 1401702 5m9s 7vgls 9mwhi - 9a7sf - - - - - 6ao2c
2h3 2 c115700 2hwco 6yw0h 9czq7 - - - 6j7mr
2j5 2 3431201 0 94k4m 9sjjs - 1u9tc 1u9tc 6536m
2jn 2 4151400 b8jk 6oz2b 9czbx - 2tgl4 28bvx 72v6x
2jt 2 c161100 2ilmo 8i0gr 9pq0o - 45h7w 29sfw 560d8
2k2 2 1301101 5m9s 6yumr 9imso - 42k45 2fdir - - - - 6ao2c
2mn 2 3115700 2 8w4xa 1ua7q - - - 6ndr7
2nm 2 8425702 5m9s 7k2ou 9indz - - - 5zgpn
2pq 2 3301201 mh3k 8ytvp 9lgq1 - 2fews 28che 6hqov
2py 2 4154100 b8jk 98sfa 9pptg - 2fews 28che 5zgpn
2rg 2 3115700 s3cw 7v89c 9eehs - - - 6yn3b
2ss 2 3141700 0 91pzu 9lh4c - 8dsrj - 6ndr7
2vn 2 4254101 b8jk 8gg4h 9h7mj - 2wbwk 2s20k 5o8kc
2vx 2 4234101 b8jk 6fctk 9bmqw - 3rg4q 2iati 5o8kc - - 85ex9
2yn 2 3145500 5m9t 9efai 9sj5g - - 28che 7bbsc
30i 2 3115700 5m9s 4mdm3 9k2cq - - - 70220
32d 2 4241201 b8jk 3x8d8 9lhbi - 2jrks 22tsd 70220
32q 2 3141300 0 86rxl 9mwhg - 94l4f 1n86k 6osx0
35j 2 4225501 3k 7vcf6 2s1mb - - 2s1mb 4m9uf
36z 2 3415502 5pfk 3u636 9efae - - 28d2p 70220
39c 2 c111100 2hwdc 6xab1 9h8mg - 4xpqg 3aat0 5k9zt
39q 2 5164100 1 8up5w 9mwhg - 2ffia 28che 5k7lt - - - - 771if
3ae 2 4111700 2 3lqw2 9k2jx - 2wd3k - 2wcpc
3fd 3 3101700 b8jk 80vbw 9h883 - 7bij4 - 6ndr7
3gk 2 3311201 2hzi9 7r73w 9k2jw - 90c84 2uwxt 70220
3i4 3 4241201 5m9s 7ipig 9blk1 - 8gkp7 28che 6ndr7
3lg 3 3144500 74 9fu21 1u9tc - 3kcpz 1u9tc 70220
3nc 2 3311201 2hzi9 9ef38 9ppm8 - 8gkp7 2s20k 70220
3oj 2 c445201 1breo 7si3l 2s1mb - - 2s1mb 57ejj
3tl 2 c414501 0 5n44t 9inzi - 8cdsu 1x45b 49nxd
3tz 2 c111100 0 62oqk 9k2y9 - 3suwo 2jple 4feyu
3ua 2 4111100 0 8dryq 9h97x - 4b4ok 29sfw 58u3q
3uw 2 4211501 6 91n80 9mvou - 8auuf 1u9f0 5351x
3y3 2 5115700 0 3q1kn 9d0x6 - - - 58riu
40w 2 1111410 0 738ab 9d0q0 - 7ods0 29sfy
417 2 5221301 6bm 5d9y9 9io6o - 3u9h2 1vpru 2xs9g
41h 2 c211301 0 7u0fx 9fu20 - 5k804 29s1h 5d5kr
44b 2 5115700 0 815gq 9iodw - - - 2i9mw
44p 2 1115700 0 98sfi 9ob91
475 2 5111420 0 5d56l 9d0iu - 5k7es 29rn8 5h84b
47b 2 1121400 0 3ix5h 5k8ec - 2wcp2 1zx2n
47o 2 3131400 1 94jiz 9ppm8 - 83vt2 28che 701nr
47w 2 c121300 4zsow 960hg 9sjjs - 8nobs 21c8r 37kn5
482 2 1121400 0 8jc1s 54k7u - 90bmm 28che
487 2 4121320 0 7ocz6 9a6zm - 5d665 29s1g 3py6y
4ar 2 7115700 0 9eg36 9r4s7
4bf 2 1145500 n6dc 98s0v 9oang - - 3iwyk
4e5 2 c121400 4zsoy 8calw 9ftnk - 8gki1 28cog 5h84b
4ei 2 1121400 0 6p7eq 9mwhg - 9a7zk 2l45v
4ev 2 4111320 2 8t7tb 9lgx8 - 83v7q 28che 5h84b
4gz 2 5135700 2 8jefm 1ua0j - - - 4je4u
4im 2 c145500 0 30lzt 9lhip - - 21cfw 4nsl6
4lc 3 c122300 0 90b1c 9mw36 - 7vfey 1zxa2 3oi1b
4ls 2 c111400 4zsow 94jj6 9mw36 - 3ixcy 1zxa2 4xnqw
4m6 3 4111110 0 94jxi 9mw36 - 3ixcy 1ua7o 5ed05
4p9 2 1135700 0 9a86q 9r4s8
4pq 2 3135500 1ekg1 8gki4 9k2cs - - 2wbb5 629g9
4rq 2 c111300 pa8 6tabo 9ef35 - 5k7ss 28ch9 2ux4x
4sc 3 1111100 vls 4z5i0 7u0fv 4z5i0 8cbsw 1vpdj
4sk 3 5411111 4 8uod3 9lhbi - 9a6zo 1hlij 2gu9u
4sv 2 1175700 0 8awmy 5q0n2 - - 42s9c - 5q0n2
4ss 3 5411111 2t4y 6qh05 9ftuv - 9a6zo 1hlij 2wbi9
4uz 2 1145500 pa8 2fgwg 9k2jx - - 4jbd0
4wa 3 5125700 2 6f5a9 95yhr - - - 5351x
4vb 2 3405701 5m9s 7k0j9 9k1yp - - - 70220
4y1 3 5211221 3if4 49oww 9efae - 6kwpu 1omqw 45gf5
4y4 3 5211111 2t4y 5q0uf 9k2r3 - 9d14c 48f4u 31yyz
4yb 2 3401201 5m9s 9d0bq 9sj5g - 4m5op 3d5bu 70220
4yn 4 1211201 w 6kozd 9in6v - 6dnjq 25ir3
4z0 3 c211111 2t4y 2jpld 9a7e0 - 2b8sq 1q2b7 3g0g3
4z8 3 5211221 2t4w 8ghbz 9in6y - 57cyr 1zwhb 4nrzh
504 1 1105720 0 8krlq 9d0bl 4gklj - 1n7s6
53j 2 c111100 8 7txuk 3yate - 3d6po 3d6po 3hfly
55f 2 1211101 pa8 2fg3o 9fugc - 1ualx 1oncg
56a 2 1175700 0 8m9r9 9k35g - - 3q06j
56w 5 1275701 1t 5bqsh 1omy4 5k9lh - 17pya - 3bpdh
5a1 1 1165700 pa8 4fekk 9insb - - 51qa7
5bz 1 3115700 0 8xgw8 3zm0t - - 3zm0t 4i05n
5ck 2 7145200 0 8xgw8 3zm0t - - 28c33 4i05n
5cz 2 1125100 0 98s82 1n86k 98s82 - 1n86k
5de 2 1125100 0 3erfv 935cw wftm - 1n8z5
5dt 2 4215721 1s 5fzwi 29u1r 4rzag - 394er 3ojfm
5e6 1 1105700 3k 8ozi1 41dhq 55v0v - 28ca9
5ee 2 3155100 0 8hzgt 9h8me - - 16b6p 6exjy
5h3 1 3105700 74 8hxve 4f3nq 25sna - 25sna 6exjy
5i6 2 1405702 0 8nmj0 77b05 34w21 - 21e0h
5jn 3 1401102 0 6krk0 934k9 - 6jfkn 28c31
5jv 1 1105700 74 6ow2s 94gxe - - 28c31
5k8 2 1125100 0 8hznz 9fu96 - - 2wbwi
5kv 3 1415101 0 7hd55 9fugc - - 2wbwi - - - 89ehz
5lk 3 1401201 0 4qfdi 9h8mg - 3ejwg 28b3g
5lu 2 4115100 0 4cl17 9fu95 - - 2tgl1 4m9n6
5mh 3 4111200 0 2wbic 98s0v - 5g0aw 26wix 43xai
5op 3 1115500 0 4wgq0 9k2r3 - - 34x9o
5rh 3 1202701 1en4 69tr6 9mwa9 97bn7 94iig 530i0 - - 9fugc
5sv 3 1401102 5m9s 6m4jh 9d04j - 69g1i 2s10y 6ne5f
5tl 3 1105100 0 4l3m7 83v7w - - 2cnyj
5vr 3 5115700 0 5931d 9h97x - - - 30j7k
5xs 3 1472701 6bk 7y6k4 9a675 - 8gjwr
5zi 3 1112500 0 4p26y 9ine2 - 45bv3 1n6zo - - - 8eyl6
60u 3 1132200 0 34vhk 9h9f2 - 75w8a 1x4qn
630 1 c115700 0 98r84 700v8 7pe9a - 46vza 6exjy
6e 2 1105700 0 8ums1 9oanl
6m 2 1101700 0 8yuv1 9oag5 - 8dpki
4vn 3 5111400 0 98sfa 9pptg - 98sf8 5332t 2ffwm
4vk 3 c111400 0 9a6zo 9pptf - 9d0is 3iwym 3pxso
4w6 3 c111300 4zsox 8p3ai 9ob91 - 9bl5n 45h80 4kua9
4vg 3 3301201 5m9s 98s84 9ob1u - 5fvjh 3g0ub 6dj6n
4v4 2 8311201 0 8up5u 9lhip - 29rnc 2uw58
4x7 1 3125510 0 8xial 9mwa8 - - 2uwjl 55wep
4w3 2 4121300 2 9efoq 9sjjr - 9bmcq 29sfy 2wcpa
4wo 2 4115200 0 3pzs8 9h97x - - 4gj7q 65awt
4x8 2 4101400 a 91q6z 9oaun - 8rtfl 3g0ub 5bpma
4w1 3 4211101 0 7ab4a 9inzi - 8i02c 3oj8e 58r4n
4vw 2 3161100 pa8 7wqsr 9imzq - 5hbw3 3g08z 4m6a0
4xb 2 4121300 0 9blr6 9r4kz - 8rtt4 29s1h 4ck1n
4w2 3 3131200 0 8ywgl 9oang - 90a8d 3wvgi 4nm1a
4vt 2 1221101 0 8nnc2 9lhpw - 1ua7q 3iwym
4xd 2 1121200 0 6jlou 9k2qy - 98rtl 51qhe
4wh 2 1221201 0 7vgls 9k2ya - 4nt6k 4hzkc
4wv 2 1121200 0 85f4z 9obg7 - 9bn5e 4e1l0
4x0 2 4161300 pa8 8ezdr 9oa96 - 7wvyx 3wuv5 2guo6
4wq 3 1341201 mh34 7u0tj 9mw2y - 8ywnl 3lpvu
4xk 2 4135200 0 46wzb 9fugb - - 2tgl3 4s0oi
4w7 2 4111200 w 5x2vd 9mwa9 - 9d1bj 508cs 54key`;
const color = s => s === undefined || s === '-' ? null : parseInt(s, 36), read = text => { const L = new Map(); for (const line of text.split('\n')) { if (!line) continue; const [q, stories, words, bits, wall, trim, base, gate, door, roofC, bayC, topC, sideC, hoodC, stepC, shutC, halfC] = line.split(' '), w = k => parseInt(words[k], 36), b = parseInt(bits, 36); L.set(parseInt(q, 36), {stories: +stories, roof: ROOFS[w(0)], bay: BAYS[w(1)], windows: PANES[w(2)], garage: GATES[w(3)], stairs: WAYS[w(4)], main: SIDES[w(5)], bays: w(6) || 0, extra: EXTRAS.filter((_, i) => b >> i & 1), wall: color(wall), trim: color(trim), base: color(base), gate: color(gate), door: color(door), roofC: color(roofC), bayC: color(bayC), topC: color(topC), sideC: color(sideC), hoodC: color(hoodC), stepC: color(stepC), shutC: color(shutC), halfC: color(halfC)}); } return L; };
/** lot number -> look */
export const LOOK = read(ROWS);
/** is the garage of this house on the right (seen from the street)? undefined: nobody knows */
export const garageRight = look => !look ? undefined : /left/.test(look.stairs) ? true : /right/.test(look.stairs) ? false : undefined;
