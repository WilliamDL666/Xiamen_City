// 岛上常见的阔叶轮廓。树干、偏冠、分杈都用相同的局部坐标，继续走原来的实例批次和花期着色。
export function islandCanopy(T, merge, variants) {
  for (let kind = 0; kind < 3; kind++) {
    const v = variants[kind];
    const wood = [], pos = [], color = [], index = [];
    let seed = 743 + kind;
    function variation() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2147483648 - 1;
    }
    function branch(x,y,z,X,Y,Z,r0,r1,n=4) {
      const vec = new T.Vector3(X-x,Y-y,Z-z);
      const part = new T.CylinderGeometry(r1,r0,vec.length(),n,1,true);
      part.deleteAttribute('uv');
      part.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vec.normalize()));
      part.translate((x+X)/2,(y+Y)/2,(z+Z)/2);
      wood.push(part);
    }
    // 每簇两到三层交错的叶缘，上沿暖，下沿冷。不同层共享顶点，平滑法线供树叶投影使用。
    function spray(x,y,z,w,h,d,n=6,large=false) {
      const phase = variation()*3, lift = variation()*.1, drape = variation()*.14;
      function put(a,b,c) {
        pos.push(x+w*a, y+h*(b+lift*a+drape*c), z+d*c);
        const light = .64 + .1*(y-4) + .27*b + .07*variation();
        color.push(light*(.91+.18*b),light,light*(1.07-.13*b));
        return pos.length/3-1;
      }
      const start = put(.1,-.94,-.1);
      const rings = large ? [[.74,-.57],[1,.04],[.69,.68]] : [[.94,-.34],[.84,.47]];
      for (let k=0;k<rings.length;k++) {
        const [r,y0] = rings[k];
        for (let j=0;j<n;j++) {
          const theta = phase + (j+.39*k+.085*variation())*2*Math.PI/n;
          const R = r*(1+.128*variation());
          const a = put(R*Math.cos(theta),y0+.16*variation(),R*Math.sin(theta));
          const b = j===n-1 ? a-j : a+1;
          if (!k) index.push(start,a,b);
          else index.push(a-n,a,b-n,b-n,a,b);
        }
      }
      const crown = put(.2*variation(),1,.2*variation());
      for(let j=0;j<n;j++) index.push(crown,crown-n+(j+1)%n,crown-n+j);
    }

    const road = kind===1;
    const lean = road ? .13 : -.09;
    branch(0,-.24,0,lean,2.84,-.066,road?.38:.31,.211,7);
    branch(lean,2.62,-.066,-.19,5.26,.09,.226,.091,5);
    if (road) {
      // 大叶榕式舒展树冠，枝梢向外探，靠树干处留出透光的小缝。凤凰木在花期材质中再横向展开。
      branch(.1,2.42,-.06,1.81,4.28,.73,.168,.075,5);
      branch(.02,2.86,-.06,-1.55,4.37,.84,.163,.076,5);
      branch(.06,2.71,-.09,-.31,4.07,-1.98,.132,.062,5);
      branch(1.09,3.56,.39,1.89,5,-.89,.113,.044);
      branch(-.73,3.62,.37,.16,4.41,1.97,.103,.05);
      spray(-.44,6.63,-.24,1.95,1.24,1.81,8,true);
      spray(1.21,6.07,.48,1.68,1.13,1.86,7,true);
      spray(-1.65,5.32,.8,1.65,1.26,1.73,7,true);
      spray(-.32,5.05,-1.69,1.93,1.23,1.44,7,true);
      spray(1.7,4.73,.64,1.48,.96,1.42,7);
      spray(.04,4.94,1.83,1.5,.88,1.34,6);
      spray(2.02,5.38,-1.18,1.13,1,1.23);
      spray(-2.01,5.89,-.91,1.18,.77,1.04);
      spray(.64,4.49,-.69,1.2,.81,1.13,5);
      spray(-1.35,4.44,1.94,.95,.68,.91,5);
    } else if (!kind) {
      // 林地阔冠，压低侧枝，簇与簇之间层叠。
      branch(-.06,2.39,0,1.62,4.38,.61,.135,.05);
      branch(-.08,2.66,0,-1.49,4.37,-.87,.13,.044);
      spray(.16,6.07,.36,2.05,1.77,2.15,8,true);
      spray(1.52,4.61,.72,1.41,1.4,1.47,7,true);
      spray(-1.39,4.75,-.83,1.45,1.43,1.58,7,true);
      spray(-1.21,5.17,1.17,1.48,1.26,1.39,7);
      spray(.89,5.29,-1.42,1.48,1.44,1.53,7);
      spray(-1.72,6.07,-.21,1.03,.91,1.14,6);
      spray(.28,4.54,.03,1.54,1.16,1.55,5);
    } else {
      // 公园高冠，锥形顶梢向一侧倾斜。
      branch(-.08,2.51,0,.97,4.1,-.73,.134,.04);
      branch(-.09,2.73,0,-1.12,4.37,.48,.129,.04);
      spray(-.38,7.09,.09,1.4,1.85,1.59,7,true);
      spray(.78,6.1,.55,1.39,1.61,1.47);
      spray(-1.02,5.03,.42,1.12,1.41,1.24);
      spray(.69,4.59,-.71,1.34,1.32,1.13);
      spray(-.62,5.84,-.98,1.29,1.49,1.18);
      spray(.25,4.25,.61,1.14,1.16,1.07,5);
    }
    const foliage = new T.BufferGeometry();
    foliage.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    foliage.setAttribute('color',new T.Float32BufferAttribute(color,3));
    foliage.setIndex(index);
    foliage.computeVertexNormals();
    v.leaf.dispose();
    v.bark.dispose();
    v.leaf = foliage;
    v.bark = merge(wood);
    for (const piece of wood) piece.dispose();
  }
}