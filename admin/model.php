<?php
const ORIGIN='https://deltacs.kz';
$dir=dirname(__DIR__,2).'/.delta-cms';
$db="$dir/catalog.json";
$defaults=json_decode(file_get_contents(__DIR__.'/defaults.json'),true,64,JSON_THROW_ON_ERROR);
function published(){
    global $db,$defaults;
    $site=is_file($db)?json_decode(file_get_contents($db),true,64,JSON_THROW_ON_ERROR)+$defaults:$defaults;
    $site['products']=array_values(array_filter($site['products'],fn($p)=>empty($p['hidden'])));
    return $site;
}
function h($v){return htmlspecialchars($v,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function js($v){return json_encode($v,JSON_HEX_TAG|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);}
function productUrl($p){return '/product.php?id='.$p['id'];}
function robotsTag(){
    if(!in_array(strtolower($_SERVER['HTTP_HOST']??''),['deltacs.kz','www.deltacs.kz'],true)) header('X-Robots-Tag: noindex, nofollow');
}
