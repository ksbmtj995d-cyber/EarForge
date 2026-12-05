"""Expose observation helpers for the installed Firefox. NVDA receives native Windows keys."""
import os
import time
from pathlib import Path
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

class Locator:
    def __init__(self,page,selector):
        self.page=page
        self.selector=selector
    def node(self):
        return self.page.driver.find_element(By.CSS_SELECTOR,self.selector)
    def wait_for(self,state="visible"):
        def found(_):
            xs=self.page.driver.find_elements(By.CSS_SELECTOR,self.selector)
            return bool(xs) and (state=="attached" or xs[0].is_displayed())
        WebDriverWait(self.page.driver,15).until(found)
    def inner_text(self):
        return self.node().get_property("innerText")
    def input_value(self):
        return self.node().get_property("value")
    def get_attribute(self,k):
        return self.node().get_attribute(k)
    def is_visible(self):
        return self.node().is_displayed()
    def set_input_files(self,fixture):
        self.wait_for(state="attached")
        p=Path(os.environ['RUNNER_TEMP'])/fixture['name']
        p.write_bytes(fixture['buffer'])
        self.node().send_keys(str(p))

class Firefox:
    def __init__(self,report):
        options=webdriver.FirefoxOptions()
        binary=Path(os.environ['ProgramFiles'])/'Mozilla Firefox'/'firefox.exe'
        if binary.exists():options.binary_location=str(binary)
        options.set_preference('intl.accept_languages','fr-FR, fr, en')
        options.set_preference('accessibility.force_disabled',-1)
        options.set_preference('browser.translations.enable',False)
        options.set_preference('browser.shell.checkDefaultBrowser',False)
        self.driver=webdriver.Firefox(options=options)
        self.report=report
        self.version=self.driver.capabilities['browserVersion']
        self.driver.set_window_rect(20,20,1100,800)
        self.scripts=[]
    def locator(self,selector):
        return Locator(self,selector)
    def evaluate(self,fn,arg=None):
        return self.driver.execute_script('return ('+fn+')(arguments[0])',arg)
    def wait_for_function(self,fn,arg=None):
        return WebDriverWait(self.driver,15).until(lambda _:self.evaluate(fn,arg))
    def wait_for_timeout(self,ms):
        time.sleep(ms/1000)
    @property
    def url(self):
        return self.driver.current_url
    def goto(self,url,wait_until=None):
        self.driver.get(url)
        for script in self.scripts:self.driver.execute_script(script)
        self.locator('#home-title').wait_for()
        # Before each journey, place the pointer on the neutral page heading to
        # transfer the OS keyboard from the browser toolbar into the document.
        self.locator('#home-title').node().click()
        self.report['actions'].append({'action':'acquire document focus on neutral heading','navigator':'Mozilla Firefox'})
    def bring_to_front(self):
        self.driver.switch_to.window(self.driver.current_window_handle)
    def reload(self,wait_until=None):
        self.goto(self.url)
    def add_init_script(self,js):
        self.scripts.append(js)
    def close(self):
        self.driver.quit()
