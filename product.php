<?php
require __DIR__.'/admin/model.php';
robotsTag();
$d=published();
$p=null;
foreach($d['products'] as $row)if($row['id']===($_GET['id']??''))$p=$row;
if(!$p){http_response_code(404);exit('<meta charset="utf-8">Товар не найден. <a href="/#catalog">В каталог</a>');}
$url=ORIGIN.productUrl($p);
$title=($p['seoTitle']??'')?:$p['name'].' — '.$p['category'].' | DELTA';
$description=($p['seoDescription']??'')?:($p['description']?:$title);
$image=ORIGIN.'/'.$p['image'];
?>
<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title><?=h($title)?></title><meta name="description" content="<?=h($description)?>">
<link rel="canonical" href="<?=h($url)?>"><meta property="og:url" content="<?=h($url)?>">
<meta property="og:title" content="<?=h($title)?>"><meta property="og:description" content="<?=h($description)?>">
<meta property="og:image" content="<?=h($image)?>"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json"><?=js(['@context'=>'https://schema.org','@type'=>'Product','name'=>$p['name'],'category'=>$p['category'],'image'=>$image,'description'=>$description,'url'=>$url])?></script>
<style>body{font:17px/1.55 Arial;color:#101a29;margin:5vw auto;padding:0 6vw;max-width:1080px}article{display:grid;grid-template-columns:40% 1fr;gap:6%;margin-top:5vw}img{width:100%;max-height:48vh;object-fit:contain}a{color:#265bea;text-decoration:none}h1{line-height:1.04;font-size:clamp(34px,4vw,60px);letter-spacing:-.04em;margin:12px 0 24px}p{white-space:pre-line}section{overflow-wrap:anywhere}dt{color:#5a667c;border-top:1px solid #dde4ee;padding-top:10px}dd{margin:0 0 12px}.btn{display:inline-block;border-radius:28px;background:#285bea;color:white;padding:13px 22px;margin:12px 0 40px}@media(max-width:700px){article{display:block}img{height:30vh}}</style>
<a href="/#catalog">← Каталог DELTA</a>
<article><img src="/<?=h($p['image'])?>" alt="<?=h($p['name'])?>"><section><?=h($p['category'])?><h1><?=h($p['name'])?></h1>
<p><?=h($p['details']?:$p['description'])?></p><dl><?php foreach($p['specs'] as $a):?><dt><?=h($a['name'])?></dt><dd><?=h($a['value'])?></dd><?php endforeach?></dl>
<a class="btn" href="/?item=<?=h($p['id'])?>#catalog">Открыть товар в каталоге →</a></section></article></html>
