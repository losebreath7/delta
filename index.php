<?php
require __DIR__.'/admin/model.php';
robotsTag();
header('Cache-Control: no-cache');
$d=published();
$c=$d['contacts'];$t=$d['content'];$seo=$d['seo'];
$s=file_get_contents(__DIR__.'/index.html');
require __DIR__.'/admin/promo.php';
$promo=promoState($dir);
if($promo['id'])$s=strtr($s,['src="delta-promo.mp4"'=>'src="'.$promo['src'].'"','poster="delta-promo-poster.jpg"'=>'poster="'.$promo['poster'].'"']);
function patch($pattern,$value){
    global $s;
    $s=preg_replace_callback($pattern,fn($m)=>$m[1].$value.$m[2],$s,1);
}
patch('~(<title>).*?(</title>)~',h($seo['title']));
foreach(['description'=>'description','og:title'=>'title','og:description'=>'description','og:image:alt'=>'alt','twitter:title'=>'title','twitter:description'=>'description','twitter:image'=>'image','og:image'=>'image'] as $key=>$field)
    patch('~((?:property|name)="'.preg_quote($key,'~').'" content=")[^"]*(")~',h(($field==='image'?ORIGIN.'/':'').$seo[$field]));
$phone=preg_replace('/\D/','',$c['phone']);
$wa=preg_replace('/\D/','',$c['wa']);
preg_match('~<script type="application/ld\+json">(.*?)</script>~',$s,$match);
$schema=json_decode($match[1],true);
$org=&$schema['@graph'][0];
$org['telephone']='+'.$phone;$org['email']=$c['email'];
$org['address']['streetAddress']=$c['address'];$org['address']['addressLocality']=$c['city'];
$org['sameAs']=array_values(array_filter([$c['instagram'],$c['telegram']]));
$schema['@graph'][1]['description']=$seo['description'];
$schema['@graph'][]=['@type'=>'ItemList','name'=>'Оборудование DELTA','itemListElement'=>array_map(fn($p,$i)=>['@type'=>'ListItem','position'=>$i+1,'url'=>ORIGIN.productUrl($p),'name'=>$p['name']],$d['products'],array_keys($d['products']))];
$s=strtr($s,['+7 747 317 32 54'=>h($c['phone']),'+77473173254'=>'+'.$phone,'+77477279737'=>'+'.$wa,'77477279737'=>$wa,'+7 747 727 97 37'=>h($c['wa']),'info@deltacs.kz'=>h($c['email'])]);
patch('~(<script type="application/ld\+json">).*?(</script>)~',js($schema));
patch('~(<h3>)Алматы(</h3>)~',h($c['city']));
patch('~(<address>).*?(</address>)~',h($c['address']));
patch('~(class="coverage-find" href=")[^"]*(")~',h($c['map']));
$social='';
foreach(['instagram'=>'Instagram','telegram'=>'Telegram'] as $k=>$label) if($c[$k])$social.='<a class="contact-line" rel="noopener" target="_blank" href="'.h($c[$k]).'">'.$label.'</a>';
patch('~(<a class="contact-line mail-line".*?</a>)(\s*</section>)~',$social);
foreach(['class="about-desc"'=>'about','id="delta-center-title"'=>'center','id="delta-center-title">[^<]*</h2><p'=>'caption','id="suppliers-title"'=>'suppliers','id="contact-inquiry-title"'=>'heading','class="inquiry-copy"'=>'intro','class="consultation-copy"'=>'footer'] as $selector=>$field)
    patch('~('.$selector.'>).*?(</(?:p|h2)>)~s',nl2br(h($t[$field])));
$logos='';
foreach($d['suppliers'] as $a){
    $size=in_array($a['size']??'',[' delta-supplier-board-mark--wide',' delta-supplier-board-mark--compact'],true)?$a['size']:'';
    $logos.='<li class="delta-supplier-board-mark'.$size.'"><img loading="lazy" src="'.h($a['image']).'" alt="'.h($a['name']).'"></li>';
}
patch('~(<ul class="delta-supplier-board-grid" role="list">).*?(</ul>)~s',$logos);
$links='';
foreach($d['products'] as $p)$links.='<a href="'.h(productUrl($p)).'">'.h($p['name']).'</a>';
patch('~(<div class="catalog-grid">)(</div>)~',$links);
$boot='<script>window.deltaPublic='.js($d).';window.deltaInbox='.(is_file("$dir/enable-inbox")?'true':'false').';</script>';
echo str_replace('</head>',$boot.'</head>',$s);
