---
title: "C++ 内存管理基础"
description: "从对象生命周期、RAII 和智能指针理解现代 C++ 的资源管理。"
pubDate: "2025-03-12"
category: "C++"
tags: ["内存管理", "RAII", "智能指针"]
---

## 对象的生命周期

对象从初始化完成后开始其生命周期，并在销毁时结束。局部自动变量通常在离开作用域时销毁。通过 `new` 创建的对象具有动态存储期，需要由对应的 `delete` 释放。忘记释放会造成泄漏，重复释放或访问已销毁的对象则可能导致未定义行为。

## 用 RAII 管理资源

RAII 将资源的获取与释放绑定到对象的构造和析构。即使函数因异常提前退出，已构造的局部对象也会在栈展开时销毁。标准库容器和智能指针都利用了这一原则。

```cpp
#include <memory>
#include <vector>

int sum() {
    auto values = std::make_unique<std::vector<int>>();
    values->push_back(42);
    return values->front();
}
```

这里的 `unique_ptr` 拥有向量，离开作用域时会自动销毁它。对于无需动态分配的对象，直接使用局部变量通常更简单。

## 选择智能指针

- `unique_ptr` 表示独占所有权，可以通过移动转移所有权。
- `shared_ptr` 通过引用计数共享所有权，最后一个拥有者释放资源时对象被销毁。
- `weak_ptr` 不拥有对象，可用于观察共享对象，并打破引用环。

## 常见错误

不要把同一个裸指针分别交给两个独立的 `shared_ptr` 管理，否则可能重复释放。优先使用 `std::make_unique` 和 `std::make_shared`，并用引用或裸指针表达不拥有资源的临时访问。
