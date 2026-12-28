---
title: uniapp 键盘遮挡解决办法
date: "2022-08-11T02:50:25.561Z"
updated: "2024-09-03T09:37:10.686593997Z"
categories:
  - - 前端开发
tags:
  - uniapp
cover: /upload/zhuye2.jpg
views: 383
comments_count: 0
likes: 0
---

**第一种方法设置paddingBottom，如下**
 ```
        <form class="commonFt" :style="{paddingBottom:contentPd+'px'}">
 		<view class="cu-form-group">
				<view class="title">原因:</view>
				<input @focus="jpHeight" @blur="jpHide" v-model="userCase.sickReason" placeholder="请输入内容"></input>
			</view>
		</form>
 ```
 ```
<script>

export default {
	data() {
		return {
			contentPd:0,
		}
	},
 
	methods: {
		// 获取键盘高度
		jpHeight(e){
			this.contentPd=e.detail.height;
		},
		// 关掉键盘
	   jpHide(){
		   this.contentPd=0
	   },
 
	},
}
</script>
```

第二种方式在pages.json中增加对应代码即可解决
```
			"style": {
				"app-plus": {
					"softinputMode":"adjustResize"
				}
			}
```
