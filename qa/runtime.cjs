const {webkit}=require('playwright');
exports.launch=()=>webkit.launch({headless:true});
